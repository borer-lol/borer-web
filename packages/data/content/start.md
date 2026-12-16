## Desktop

Use the desktop app to read a binary in a native workspace. Keep the function
list on the left and open several views of the same file in tabs.

### Get the app

Open the [latest release](https://github.com/borer-lol/borer/releases/latest)
and choose the desktop download for your system.

| System | Desktop download |
| --- | --- |
| Windows x64 | `.msi` installer |
| macOS, Apple silicon or Intel | `.dmg` for your processor |
| Linux x64 | `.tar.gz` archive |

The packages are unsigned. The release includes `SHA256SUMS` to check your
download. See the [installation notes](https://github.com/borer-lol/borer/blob/main/packaging/borer-app/README.md)
for instructions specific to your system.

### Open a file

Drop a file onto the window or press `Ctrl+O`. Once the function list fills
in, choose a function to read its decompiled code. The listing, graph and hex
views let you look at the same file from different angles.

### Find an action

Open the command palette with `Ctrl+Shift+P` or `Cmd+Shift+P` on macOS.
Search by action name to find the views and commands available in the workspace.

[Supported architectures and file formats](/docs/platforms)

## CLI

Use the command line to run borer from a terminal or a script. The CLI and
MCP server share one executable.

### Install the command

Follow the [install guide](/docs/install) to get the executable for your
system. The one-line installer also registers borer with supported MCP clients.
If you only need the CLI, the guide lists package managers too.

### Check the installation

In a terminal, ask borer to list its commands.

```bash
borer help
```

If your shell cannot find `borer`, check that the install directory is on
your `PATH` and reopen the terminal.

### Choose a command

The [quick start](/docs/quick-start) includes command-line examples and file
options. See [platforms](/docs/platforms) for the formats borer reads.

## MCP

Use the MCP server to connect borer to an AI client. Your client starts the
same executable as the CLI, without command-line arguments.

### Connect a client

If you ran the [one-line installer](/docs/install), restart the clients it
listed. The installer registers borer with the clients it recognizes.

If you installed borer through a package manager, preview the entries borer
would add to your client settings.

```bash
borer setup
```

Review the proposed changes before using `borer setup --apply`, then restart
the affected clients. The [install guide](/docs/install) also covers manual
configuration and removal.

### Read the reference

The [tool reference](/docs/tools) lists each tool's parameters and shows an
example request. [Resources](/docs/resources) lists the URI templates that
clients can read.
