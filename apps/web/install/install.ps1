# Installs borer on Windows and registers it with every MCP client it finds
# (Claude Code, Claude Desktop, Cursor, Windsurf, VS Code, Gemini CLI, Codex
# CLI, Zed):
#
#   irm https://borer.lol/install.ps1 | iex
#
# Served by the borer site at /install.ps1 (apps/web/install/install.ps1).
#
# It downloads the release archive, checks it against the release's
# SHA256SUMS, puts borer.exe in $env:BORER_INSTALL (default
# %LOCALAPPDATA%\Programs\borer), adds that folder to the user PATH and runs
# `borer setup --apply`.
#
#   $env:BORER_VERSION = 'v0.1.0'   install that release instead of the latest
#   $env:BORER_INSTALL = '<dir>'    install there instead
#   $env:BORER_NO_SETUP = '1'       install only; register nothing
#   $env:BORER_MIRROR = '<url>'     fetch release files from <url>/<tag>/ (needs BORER_VERSION)
#   $env:BORER_NO_PATH = '1'        leave the user PATH alone
#
# It lists borer under Settings > Apps > Installed apps, whose Uninstall runs
# this script's uninstall mode. Or run it with -Uninstall (or with
# $env:BORER_UNINSTALL = '1'):
#
#   & ([scriptblock]::Create((irm https://borer.lol/install.ps1))) -Uninstall
#
# That runs `borer setup --apply --remove`, deletes borer.exe, the copies set aside
# beside it, its PATH entry and borer's cache (%LOCALAPPDATA%\borer), and says
# what it left.
#
# The whole script is one script block, run on its last line: a download cut
# short runs nothing, and its variables and $ErrorActionPreference stay out of
# the session that ran `iex`.

param([switch]$Uninstall)

& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'

  $repo = 'borer-lol/borer'
  $dir = if ($env:BORER_INSTALL) { $env:BORER_INSTALL } else { Join-Path $env:LOCALAPPDATA 'Programs\borer' }

  function Say([string]$text) { Write-Host "borer: $text" }

  # The user PATH as the registry keeps it, %VAR% entries unexpanded, and its
  # value kind. [Environment]::GetEnvironmentVariable expands them, and
  # writing that back would pin an entry like %USERPROFILE%\.cargo\bin to
  # today's path.
  function Get-UserPath {
    $key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey('Environment')
    try {
      $value = $key.GetValue('Path', '', [Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
      $kind = if ($key.GetValueNames() -contains 'Path') { $key.GetValueKind('Path') }
              else { [Microsoft.Win32.RegistryValueKind]::ExpandString }
      @{ Value = [string]$value; Kind = $kind }
    } finally { $key.Close() }
  }

  # Writes the user PATH back with the kind it had, then tells running
  # programs: setting and clearing a user variable through .NET broadcasts
  # the WM_SETTINGCHANGE that Explorer and new terminals listen for.
  function Set-UserPath([string]$value, [Microsoft.Win32.RegistryValueKind]$kind) {
    $key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey('Environment')
    try { $key.SetValue('Path', $value, $kind) } finally { $key.Close() }
    $probe = 'BORER_INSTALL_' + [Guid]::NewGuid().ToString('N')
    [Environment]::SetEnvironmentVariable($probe, '1', 'User')
    [Environment]::SetEnvironmentVariable($probe, $null, 'User')
  }

  # The copies of borer set aside in $dir: this script's borer.exe.old and
  # borer.exe.N.old, `borer update`'s borer.old and borer.N.old, and the
  # .borer.update an interrupted update leaves.
  function Get-Leftover([string]$dir) {
    Get-ChildItem $dir -Force -File -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -match '^borer(\.exe)?(\.\d+)?\.old$' -or $_.Name -eq '.borer.update' }
  }

  # The entry Settings > Apps > Installed apps lists borer under, so it
  # uninstalls like any program: its Uninstall runs this script's -Uninstall.
  $apps = 'Software\Microsoft\Windows\CurrentVersion\Uninstall\borer'

  # Whether a PATH entry names $dir, once its %VAR%s are expanded.
  function Test-PathEntry([string]$entry, [string]$dir) {
    $entry -and [Environment]::ExpandEnvironmentVariables($entry).TrimEnd('\') -eq $dir.TrimEnd('\')
  }

  if ($Uninstall -or $env:BORER_UNINSTALL -eq '1') {
    $exe = Join-Path $dir 'borer.exe'
    $left = @()
    if (Test-Path $exe) {
      # Before borer.exe goes: it is what knows each client's config.
      Say 'removing borer from the MCP clients it registered with'
      $removed = try { & $exe setup --apply --remove; $LASTEXITCODE -eq 0 } catch { $false }
      if (-not $removed) {
        $left += "MCP client registrations: 'borer setup --apply --remove' failed; remove the borer server from each client's MCP settings"
      }
      try {
        Remove-Item $exe -Force
        Say "removed $exe"
      } catch {
        # A running borer cannot be deleted, only renamed.
        $aside = "$exe.old"
        for ($n = 1; Test-Path $aside; $n++) { $aside = "$exe.$n.old" }
        Move-Item $exe $aside
      }
    } else {
      $left += "MCP client registrations, if any: no $exe to run 'borer setup --apply --remove' with; remove the borer server from each client's MCP settings"
    }
    Get-Leftover $dir | ForEach-Object { Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue }
    foreach ($f in @(Get-Leftover $dir)) { $left += "$($f.FullName): still running; delete it once its MCP client exits" }
    if ((Test-Path $dir) -and -not (Get-ChildItem $dir -Force)) { Remove-Item $dir -Force }

    # The PATH entry goes with the folder; a folder that holds other files
    # keeps it.
    if (Test-Path $dir) {
      $left += "$dir and its PATH entry: the folder holds other files"
    } else {
      $user = Get-UserPath
      $entries = @($user.Value -split ';')
      $keep = @($entries | Where-Object { -not (Test-PathEntry $_ $dir) })
      if ($keep.Count -ne $entries.Count) {
        Set-UserPath ($keep -join ';') $user.Kind
        Say "removed $dir from your PATH"
      }
    }

    # borer's cache: indexes, fetched PDBs and the update check's answer. Saved
    # projects and exports (its projects folder) are the user's work and stay.
    $cache = Join-Path $env:LOCALAPPDATA 'borer'
    if (Test-Path $cache) {
      try {
        Get-ChildItem $cache -Force | Where-Object { $_.Name -ne 'projects' } | Remove-Item -Recurse -Force
        if (-not (Get-ChildItem $cache -Force)) { Remove-Item $cache -Force }
        Say "removed the cache, $cache"
      } catch {
        $left += "${cache}: a running borer holds part of it; delete it once borer exits"
      }
      if (Test-Path (Join-Path $cache 'projects')) { $left += "$(Join-Path $cache 'projects'): your saved projects and exports" }
    }
    foreach ($v in 'BORER_CACHE_DIR', 'BORER_SYMCACHE') {
      $at = [Environment]::GetEnvironmentVariable($v)
      if ($at) { $left += "${at}: the cache $v points at, and the variable itself" }
    }

    [Microsoft.Win32.Registry]::CurrentUser.DeleteSubKeyTree($apps, $false)

    if ($left) {
      Say 'left in place:'
      $left | ForEach-Object { Write-Host "  $_" }
    } else {
      Say 'uninstalled'
    }
    return
  }

  if ([Environment]::Is64BitOperatingSystem -eq $false) { throw 'borer: needs 64-bit Windows' }
  $target = 'x86_64-pc-windows-msvc'

  # The latest release's tag, from where /releases/latest redirects, as
  # install.sh finds it (the API allows an address 60 requests an hour).
  $tag = $env:BORER_VERSION
  if (-not $tag) {
    try {
      $r = Invoke-WebRequest "https://github.com/$repo/releases/latest" -Method Head -UseBasicParsing
    } catch {
      throw 'borer: could not reach GitHub'
    }
    # Windows PowerShell 5.1 answers with an HttpWebResponse, PowerShell 7
    # with an HttpResponseMessage: each keeps the final URL in its own place.
    $final = if ($r.BaseResponse.ResponseUri) { $r.BaseResponse.ResponseUri } else { $r.BaseResponse.RequestMessage.RequestUri }
    $tag = $final.AbsolutePath.TrimEnd('/').Split('/')[-1]
    if (-not $tag -or $tag -eq 'latest') { throw 'borer: no release published yet' }
  }

  $name = "borer-$tag-$target"
  $base = if ($env:BORER_MIRROR) { "$env:BORER_MIRROR/$tag" } else { "https://github.com/$repo/releases/download/$tag" }
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ([Guid]::NewGuid())
  New-Item -ItemType Directory -Path $tmp | Out-Null
  try {
    Say "downloading $name"
    Invoke-WebRequest "$base/$name.zip" -OutFile (Join-Path $tmp "$name.zip") -UseBasicParsing
    Invoke-WebRequest "$base/SHA256SUMS" -OutFile (Join-Path $tmp 'SHA256SUMS') -UseBasicParsing

    $want = Get-Content (Join-Path $tmp 'SHA256SUMS') |
      ForEach-Object { $f = $_ -split '\s+'; if ($f[1] -eq "$name.zip" -or $f[1] -eq "*$name.zip") { $f[0] } } |
      Select-Object -First 1
    if (-not $want) { throw "borer: SHA256SUMS lists no $name.zip" }
    $got = (Get-FileHash (Join-Path $tmp "$name.zip") -Algorithm SHA256).Hash
    if ($got -ne $want) { throw "borer: checksum mismatch for $name.zip" }

    Expand-Archive (Join-Path $tmp "$name.zip") -DestinationPath $tmp
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    $exe = Join-Path $dir 'borer.exe'
    # A running borer (an MCP client keeps one open) cannot be overwritten, but
    # it can be renamed: move it aside, as `borer update` does.
    # A copy set aside before may still run too, so its name can stay taken:
    # clear the ones nothing runs and set this one aside under a free name.
    Get-Leftover $dir | ForEach-Object { Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue }
    if (Test-Path $exe) {
      $aside = "$exe.old"
      for ($n = 1; Test-Path $aside; $n++) { $aside = "$exe.$n.old" }
      Move-Item $exe $aside
    }
    Copy-Item (Join-Path $tmp "$name\borer.exe") $exe -Force
    Say "installed $tag to $dir\borer.exe"
  } finally {
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
  }

  # On the user PATH, for new shells.
  if ($env:BORER_NO_PATH -ne '1') {
    $user = Get-UserPath
    if (-not (@($user.Value -split ';') | Where-Object { Test-PathEntry $_ $dir })) {
      Set-UserPath ($(if ($user.Value) { $user.Value.TrimEnd(';') + ';' }) + $dir) $user.Kind
      Say "added $dir to your PATH (new shells will see it)"
    }
  }

  $exe = Join-Path $dir 'borer.exe'
  $remove = "powershell.exe -NoProfile -ExecutionPolicy Bypass -Command `"`$env:BORER_INSTALL='$dir'; & ([scriptblock]::Create((irm https://borer.lol/install.ps1))) -Uninstall`""
  $key = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey($apps)
  try {
    $key.SetValue('DisplayName', 'borer')
    $key.SetValue('DisplayVersion', $tag.TrimStart('v'))
    $key.SetValue('Publisher', 'borer')
    $key.SetValue('DisplayIcon', $exe)
    $key.SetValue('InstallLocation', $dir)
    $key.SetValue('URLInfoAbout', 'https://borer.lol')
    $key.SetValue('UninstallString', $remove)
    $key.SetValue('QuietUninstallString', $remove)
    $key.SetValue('EstimatedSize', [int]((Get-Item $exe).Length / 1KB), [Microsoft.Win32.RegistryValueKind]::DWord)
    $key.SetValue('NoModify', 1, [Microsoft.Win32.RegistryValueKind]::DWord)
    $key.SetValue('NoRepair', 1, [Microsoft.Win32.RegistryValueKind]::DWord)
  } finally { $key.Close() }

  if ($env:BORER_NO_SETUP -eq '1') {
    Say "skipped setup; run: $dir\borer.exe setup --apply"
  } else {
    & (Join-Path $dir 'borer.exe') setup --apply
  }
}
