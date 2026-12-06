# AGENTS.md

Project guide for AI coding agents working on **AsaJS**.

## Overview

**AsaJS** is an ESM TypeScript framework (`"type": "module"`, `"module": "nodenext"`) for creating **Minecraft: Bedrock Edition JSON-UI** resource packs programmatically in TypeScript or JavaScript.

- **Compiler / Typecheck:** TypeScript (`tsc` -> `dist/js/` and `dist/types/`)
- **Script & Test Runner:** Bun (`bun`)
- **Runtime Dependencies:** `jsonc-parser` (keep runtime dependencies minimal)

---

## Commands

```bash
# Type-check only (safe: does NOT touch local Minecraft gamedata)
./node_modules/.bin/tsc --noEmit

# Build dist/js and dist/types
bun run build

# Watch mode
bun run dev

# Run sample pack in test/app.ts
# NOTE: Triggers beforeExit build hook, writes asajs.config.js if missing,
# and links/enables pack in local Minecraft gamedata if autoImport/autoEnable are true.
bun run test
```

### Regenerating Vanilla UI & Schema Definitions

Only run these when updating Minecraft Bedrock vanilla UI data or JSON-UI schemas (requires network for `prefetch` and `gen:items`):

```bash
bun run prefetch                # Fetch ui.schema.json + vanilla UI files into cache/ (--preview for Preview branch)
bun run vanilla:defs            # Generate cache/vanilla-defs.json & src/analyzer/vanilladefs.ts
bun run gen:enums               # Generate src/types/enums/*.ts from cache/ui.schema.json + extends/*.txt
bun run gen:items               # Fetch item aux IDs & generate src/types/enums/Items.ts (--preview optional)
bun run gen:autocomplete        # Generate src/types/vanilla/intellisense.ts & paths.ts
bun run vanilla:paths-optimize  # Collapse single-file namespaces in src/types/vanilla/paths.ts
```

---

## Architecture & Module Map

```text
config.d.ts                 Public configuration types (Config, RetBindingValue)
resources/                  Default asajs.config.js template & pack_icon.png
extends/                    Extra enum values (binding.txt, button_id.txt) merged by scripts/enum.ts
scripts/                    Maintainer codegen & prefetch scripts (run with Bun)
src/
├── index.ts                Package entry point (side-effectful: loads PreCompile, Configuration, builder, installer)
├── components/             Public fluent builders & helpers
│   ├── UI.ts               UI and ModifyUI classes
│   ├── Animation.ts        Multi-keyframe Animation builder (none, frame, smooth, smooth_loop)
│   ├── AnimationKeyframe.ts Single keyframe element
│   ├── KeyframeController.ts Internal keyframe wrapper for Animation
│   ├── Factory.ts          FactoryManager builder
│   ├── Utils.ts            Element/keyframe/animation factories, Modify(), Color(), s/bs/vs, f/b, ResolveBinding()
│   └── API.ts              Build lifecycle hooks (API.onBuildFinish)
├── compilers/              Internal compilation, expression parser, and pack installer
│   ├── PreCompile.ts       Non-enumerable Map/Array helpers & ANSI-sanitized Log()
│   ├── Configuration.ts    CLI flags (--debug, --build, --link, --unlink), asajs.config.js loader, ui_analyzer trigger
│   ├── Memory.ts           In-memory element registry per output file & MemoryModify cache
│   ├── FormatProperties.ts Normalizes #bag -> property_bag, $var|d -> $var|default, anchor, fit_to_width
│   ├── SafePath.ts         Path containment, symlink checks, identifier & prototype-pollution guards
│   ├── bindings/           Expression compiler ([ ... ] -> Bedrock JSON-UI bindings)
│   │   ├── Lexer.ts        Tokenizer (variables, operators, radix ints, strings, f'...#{...}...' templates)
│   │   ├── Parser.ts       Recursive-descent parser (ternary, logical, comparison, modulo, unary, calls)
│   │   ├── Function.ts     Built-in binding functions (abs, sqrt, strlen, starts_with, str_slice, bind, etc.)
│   │   ├── Checker.ts      Token/character predicates
│   │   └── Binary.ts       Bitwise/binary binding helpers
│   └── ui/                 Output writer & game linker
│       ├── builder.ts      process.on("beforeExit") pipeline: emits JSON-UI, manifest.json, .gitignore, pack_icon.png
│       ├── buildcache.ts   Serialized async read/write queue for <buildFolder>/cache.json
│       ├── linker.ts       Clears tracked build files & manages development_resource_packs symlink/junction
│       ├── installer.ts    Detects gamedata (Windows GDK/UWP, Linux bedrock-on-linux GDK & mcpelauncher) & toggles global_resource_packs.json
│       └── manifest.ts     Generates Bedrock format_version 2 manifest.json
├── analyzer/               Third-party resource pack UI analyzer (custom/<pack>/ -> typed Modify() module)
│   ├── rebaseUIFiles.ts    Strips JSONC comments & normalizes JSON in custom/<pack>/
│   ├── generate-ui-defs.ts Scans elements, controls, and extends chains into database/<pack>-defs.json
│   ├── generate-code.ts    Emits TypeScript Modify() wrapper & types for analyzed packs
│   └── vanilladefs.ts      GENERATED vanilla element definitions
└── types/
    ├── properties/         Handwritten JSON-UI property interfaces (Control, Layout, Sprite, Text, CustomRenderer, etc.)
    ├── enums/              Auto-generated schema enums + 3 HANDWRITTEN files (ArrayName.ts, Operation.ts, SmartAnimation.ts)
    └── vanilla/            GENERATED intellisense.ts & paths.ts
```

---

## Generated vs. Handwritten Files

- **DO NOT hand-edit generated files** without updating their generator in `scripts/`:
  - `src/analyzer/vanilladefs.ts` (generated by `scripts/vanilladefs.ts`)
  - `src/types/vanilla/intellisense.ts` and `src/types/vanilla/paths.ts` (generated by `scripts/autocomplete-build.ts` + `scripts/paths-optimize.ts`)
  - `src/types/enums/Items.ts` (generated by `scripts/items.ts`)
  - Schema-derived files in `src/types/enums/*.ts` and `src/types/enums/index.ts` (generated by `scripts/enum.ts`)
- **Handwritten files inside `src/types/enums/`** (safe to edit directly, not overwritten unless colliding with schema):
  - `src/types/enums/ArrayName.ts`
  - `src/types/enums/Operation.ts`
  - `src/types/enums/SmartAnimation.ts`

---

## Code Style & Conventions

- **Module Resolution (`NodeNext`):** Every relative import in `src/` and `config.d.ts` **must** use the `.js` extension (e.g., `import { UI } from "./UI.js"`), even when importing `.ts` source files.
- **Formatting:** Use **tabs** for indentation, **double quotes** (`"`), and **no semicolons** (except where required before leading `[` or `(`).
- **Strict TypeScript:** `strict: true` is enabled. Do not introduce `@ts-ignore` or `@ts-expect-error`; use type narrowing, generics, or conditional `infer` types.
- **Immutability on Inputs:** Do not mutate caller-supplied `properties` or `BindingItem` objects in-place (`FormatProperties`, `FormatAnimationProperties`, `ResolveBinding`, `Animation` clone inputs before transforming).
- **Import-Time Side Effects:** Remember that importing `src/index.ts` (or `Configuration.ts` / `builder.ts`) evaluates CLI flags, reads/creates `asajs.config.js` in `process.cwd()`, and registers the `beforeExit` build pipeline. Keep pure utilities decoupled where possible.

---

## Security Invariants

`AsaJS` processes untrusted third-party `.mcpack` / JSON-UI files via `ui_analyzer` and manages symlinks/files near user game directories. Preserve these invariants on every change:

1. **Path Containment (`src/compilers/SafePath.ts`):**
   - Validate pack/folder names with `assertSafeName()`.
   - Resolve all reads, writes, and deletions inside `buildFolder`, `custom/<pack>`, `database/`, and `cache/` using `resolveContainedPath()`.
   - Reject symlinks when scanning/rebasing untrusted packs via `isSafeRegularFile()`.
2. **Safe Symlink Unlinking (`src/compilers/ui/linker.ts`):**
   - Validate `build-key` against `/^asajs-build-[a-z0-9_]+$/i`.
   - Always check `(await fs.lstat(targetPath)).isSymbolicLink()` before calling `fs.unlink(targetPath)`.
3. **Code Generation Escaping (`src/analyzer/generate-code.ts`, `scripts/*`):**
   - Escape all emitted string keys and string literals with `JSON.stringify()`.
   - Sanitize generated TypeScript identifiers (`[^A-Za-z0-9_]` -> `_`, prefix leading digits, avoid reserved identifiers).
4. **Prototype Pollution Prevention:**
   - Guard dynamic keys with `isForbiddenKey()` (`__proto__`, `constructor`, `prototype`) and `Object.hasOwn()`.
   - Use `Object.create(null)` for dynamic lookup maps (`MemoryModify`, analyzer output maps).
   - Keep `Map.prototype` / `Array.prototype` extensions in `PreCompile.ts` `enumerable: false`.
