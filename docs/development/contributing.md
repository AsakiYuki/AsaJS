---
title: Contributing
---

# Contributing

## Setup

```bash
git clone https://github.com/asakiyuki/asajs
cd asajs
bun install   # or npm install
```

## Commands

| Command | What it does |
|---|---|
| `./node_modules/.bin/tsc --noEmit` | Type-check only. **Safe**: touches no game folders. |
| `bun run build` | Compile to `dist/js` and `dist/types` |
| `bun run dev` | TypeScript watch mode |
| `bun run test` | Run the sample pack in `test/app.ts`. ⚠ Runs the full build pipeline, creates `asajs.config.js` if absent, and links/enables the pack in your Minecraft gamedata when configured. |

### Regenerating vanilla data

Only when Minecraft updates (needs network for `prefetch` and `gen:items`):

```bash
bun run prefetch                # ui.schema.json + vanilla UI files into cache/ (--preview for Preview)
bun run vanilla:defs            # cache/vanilla-defs.json + src/analyzer/vanilladefs.ts
bun run gen:enums               # src/types/enums/*.ts from the schema + extends/*.txt
bun run gen:items               # item aux IDs → src/types/enums/Items.ts
bun run gen:autocomplete        # src/types/vanilla/intellisense.ts and paths.ts
bun run vanilla:paths-optimize  # collapse single-file namespaces in paths.ts
```

`bun run full-build` runs all of them plus `build`.

## Source map

```text
config.d.ts          Public config types
resources/           Default config template and pack icon
extends/             Extra enum values (binding.txt, button_id.txt)
scripts/             Codegen and prefetch scripts (Bun)
src/
├─ index.ts          Package entry (side-effectful)
├─ components/       UI, ModifyUI, Animation, AnimationKeyframe, Factory, Utils, API
├─ compilers/        PreCompile, Configuration, Memory, FormatProperties, SafePath
│  ├─ bindings/      Lexer → Parser → Function (expression compiler)
│  └─ ui/            builder, buildcache, linker, installer, manifest
├─ analyzer/         Third-party pack analyzer (+ generated vanilladefs.ts)
└─ types/            properties (handwritten), enums (generated + 3 handwritten), vanilla (generated)
```

## Generated vs. handwritten

**Never hand-edit** these; change the generator in `scripts/` and regenerate:

- `src/analyzer/vanilladefs.ts`
- `src/types/vanilla/*`
- `src/types/enums/Items.ts` and the schema-derived `src/types/enums/*.ts` (+ `index.ts`)

Handwritten exceptions in `src/types/enums/`: `ArrayName.ts`, `Operation.ts`, `SmartAnimation.ts`.

## Code style

- ESM `NodeNext`: **relative imports must end in `.js`** (also in `config.d.ts`).
- Tabs, double quotes, no semicolons (except where a leading `[` or `(` needs one).
- `strict` TypeScript; no `@ts-ignore` / `@ts-expect-error`.
- Don't mutate caller-supplied `properties` or binding objects; clone first.
- Importing `src/index.ts`, `Configuration.ts` or `builder.ts` has side effects (CLI flags, config file, `beforeExit` hook); keep pure helpers separate.

## Security rules

AsaJS processes untrusted `.mcpack` / JSON-UI files and manages links near game data. Preserve these:

1. **Paths**: validate names with `assertSafeName()`, resolve through `resolveContainedPath()`, reject symlinks with `isSafeRegularFile()`.
2. **Unlinking**: `build-key` must match `/^asajs-build-[a-z0-9_]+$/i`; call `fs.lstat()` and confirm `isSymbolicLink()` before `fs.unlink()`.
3. **Codegen**: emit strings with `JSON.stringify()`; sanitize identifiers (`[^A-Za-z0-9_]` → `_`, prefix leading digits, avoid reserved names).
4. **Prototype pollution**: guard keys with `isForbiddenKey()` and `Object.hasOwn()`; use `Object.create(null)` for dynamic maps; keep `Map`/`Array` prototype extensions non-enumerable.

## Pull requests

1. `./node_modules/.bin/tsc --noEmit` must pass.
2. Describe user-visible changes and update the relevant page in `docs/`.
3. Keep runtime dependencies minimal (currently only `jsonc-parser`).
