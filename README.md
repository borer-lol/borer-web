# borer-web

The website for [borer](https://github.com/borer-lol/borer): a landing page,
the docs, the tool reference, and the brand.

The Desktop, CLI and MCP guides live in `packages/data/content/start.md`.
Borer's README supplies the general documentation. The tool and resource
reference comes from the server's own `tools/list` and `resources/templates/list`.
The examples are real MCP answers.

## Contributing

Open pull requests against [dev](https://github.com/borer-lol/borer-web/tree/dev).
Start from that branch, run `bun run check`, and include the result in your pull request.
Maintainers promote reviewed changes to `main`, the production branch on Railway.

Keep local settings in untracked environment files. Check generated examples and
images for personal details before committing them. Send private reports to
[security@borer.lol](mailto:security@borer.lol).

## Layout

| Path | What it is |
| --- | --- |
| `apps/web` | The site: TanStack Start on React 19, Tailwind 4, Base UI. Prerendered, plus a small server run by Bun. |
| `packages/data` | `bun run sync` pulls borer's facts into `generated/*.json`; Zod schemas check them at every import. |
| `packages/brand` | The mark, the wordmark, the bore, the tokens, the grain, and the renders of every logo, banner and video. |
| `scripts/gate.ts` | `bun run check`: what "done" means. |

## Run it locally

Bun 1.3: the package manager, the workspace and the runtime.

```bash
bun install --frozen-lockfile --linker hoisted
bun run dev         # http://localhost:3000
```

The production build, served the way Railway serves it:

```bash
bun run build
PORT=3000 bun run start
```

## Update the guides

Edit `packages/data/content/start.md` or the files in `packages/data/content/plugins/`.
Run `bun run --filter @borer/data plugins` to refresh both guides and commit the
updated snapshots. These pages also feed site search and the Markdown mirrors.

## Update the facts

With a built borer next to this repository (`../borer/target/release/borer`):

```bash
bun run sync
```

`BORER_REPO`, `BORER_BIN` and `SAMPLE_BIN` override where it looks. The
samples are taken on `C:\Windows\System32\notepad.exe` by default. Commit
what `generated/` gains: the deployed build reads the snapshot and never runs
borer.

`sync` fails when the README's tool areas and the server's `tools/list`
disagree, so the docs cannot drift from the server unnoticed.

## Update the brand

Edit `packages/brand/src`, then:

```bash
bun run render                    # logo, banners, videos (about 7 minutes)
bun run render logo banner        # only those
bun run render video:session      # one video
```

It needs Chrome (`CHROME` overrides the path) and ffmpeg. The videos'
sound is synthesized from each scene's cues in `src/sound.ts`.

## Check

```bash
bun run check
```

The steps, in order:

1. The generated brand and data files are what their generators make.
2. Biome, then Oxlint with type information.
3. `tsc` for every package. TypeScript 7 runs with `strict`,
   `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
4. Knip, for unused files, exports and dependencies.
5. A prerendered production build.
6. A check that every internal link in the built HTML lands on a page.
7. The home page, served by `serve.ts`, measured in Chrome as a phone on a
   throttled connection.

The budget is LCP under 1 s, CLS 0, and no more than 140 KB of JavaScript.

## Deploy on Railway

Connect the GitHub repository. Railpack sees `bun.lock` and installs Bun at the
version `packageManager` names; `railway.json` pins the rest.

| Setting | Value |
| --- | --- |
| Install | `bun install --frozen-lockfile` (Railpack's own step) |
| Build command | `bun run build`: refreshes the benchmark from borer's main, then the prerendered build |
| Start command | `bun run start` |
| Port | Railway's `PORT`; `serve.ts` listens on it |

`serve.ts` holds every prerendered page and asset in memory, brotli- and
gzip-compressed once at startup. Hashed assets are cached for a year. Anything
else, including the server functions that client navigation calls, goes to
Start's handler.

## License

The [MIT license](LICENSE) covers the original website code. It excludes Borer's
name, logos, artwork, and other branding in `packages/brand`. The underlying
[Borer project](https://github.com/borer-lol/borer/blob/dev/README.md#license) and material
reproduced from it retain their own license. Third-party materials retain their
respective licenses.
