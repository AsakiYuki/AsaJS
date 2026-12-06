---
title: Getting Started
---

# Getting Started

## Requirements

- **Node.js** (or **Bun**) with ESM support.
- Minecraft: Bedrock Edition, if you want automatic install (Windows GDK/UWP; Linux via bedrock-on-linux or mcpelauncher). See [Build & Install](./build-install.md).

## Create a project

```bash
npx create-asajs
```

Or add it to an existing project:

```bash
npm install asajs
```

Your `package.json` needs `"type": "module"` (or use `.mjs` files), because AsaJS is ESM-only.

## Hello World

Create `index.js`:

```javascript
import { Anchor, Label, Modify } from "asajs"

const label = Label({
	text: "Hello World from my Custom UI!",
	shadow: true,
	anchor: Anchor.TOP_MIDDLE,
	offset: [0, 10],
})

// Insert the label at the top of the start screen
Modify("start", "start_screen_content").insertChild(label)
```

Run it:

```bash
node index.js
# or
bun index.js
```

The console prints `[INFO] ... created!` lines and a **PACK INFO** block (name, description, version, UUID, install path).

## What the first run creates

Importing `asajs` has deliberate **side effects**:

| File / folder | When | Notes |
|---|---|---|
| `asajs.config.js` | If missing | Generated from a template, with `import { RandomBindingString } from "asajs"` on top |
| `.gitignore` | If missing | Contains `node_modules` and `custom` |
| `build/` | On build | The output pack (change with `compiler.buildFolder`) |
| `build/cache.json` | On build | Pack UUIDs, `build-key`, list of generated files, last gamedata path |

> These happen at **import time**, so always run AsaJS from the project root (it reads `process.cwd()`).

## Suggested project layout

```text
my-pack/
├─ asajs.config.js     # configuration (auto-generated)
├─ package.json
├─ index.js            # entry: create elements + Modify
├─ src/                # split your UI code if you like
├─ custom/             # (optional) third-party packs for the UI Analyzer
├─ database/           # (generated) analyzer data for third-party packs
└─ build/              # (generated) the finished resource pack
```

## Lifecycle of a run

```text
import "asajs"
   │  reads CLI flags, reads/creates asajs.config.js, creates .gitignore,
   │  optionally runs the UI Analyzer
   ▼
your code runs
   │  Panel()/Label()/Modify()... each registers itself in memory
   ▼
process about to exit (beforeExit)
   │  1. if the expression Parser reported an error → stop, NO build
   │  2. create build/ and delete files AsaJS generated last time
   │  3. write the JSON-UI files, ui/_ui_defs.json, ui/_global_variables.json (if set)
   │  4. write manifest.json, .gitignore, pack_icon.png, cache.json
   │  5. link build/ into the game's development_resource_packs
   │  6. enable (autoEnable) or disable the pack in global_resource_packs.json
   │  7. print PACK INFO, run API.onBuildFinish callbacks
   ▼
exit
```

### Important notes

- **Do not call `process.exit()`.** The build lives in `beforeExit`; a hard exit skips it. (`Color()` itself only exits on an invalid color.)
- A syntax error in a binding expression sets `Parser.hasError` and the **build is skipped**, so a broken pack is never written.
- Each build **deletes the files AsaJS generated previously** (tracked in `cache.json`) before writing again. Files you add to `build/` yourself are left alone.

## Next steps

- Learn the options in [Configuration](./configuration.md).
- Build your own elements: [Creating Elements](../ui/elements.md).
- Edit the game's UI: [Modifying Vanilla UI](../ui/modify.md).
