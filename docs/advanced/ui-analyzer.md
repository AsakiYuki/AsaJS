---
title: UI Analyzer
---

# UI Analyzer

The analyzer reads a **third-party resource pack** and generates a typed `Modify()` function for it, so you can modify that pack's UI with the same autocompletion you get for vanilla.

## Setup

1. Put the pack under `custom/<pack>/`. It must contain `ui/_ui_defs.json`:

   ```text
   custom/
   └─ MyFavouritePack/
      └─ ui/
         ├─ _ui_defs.json
         └─ ...
   ```

2. Enable it in `asajs.config.js`:

   ```javascript
   ui_analyzer: {
   	enabled: true,
   	generate_path: "src/modify",
   	imports: ["MyFavouritePack"],
   }
   ```

3. Run your script. On import AsaJS generates:

   | Output | Content |
   |---|---|
   | `database/<pack>-defs.json` | Element index: file, type, parent (`extends`), children |
   | `<generate_path>/<pack>.ts` | The typed `Modify` export and path map |

4. Import and use it:

   ```typescript
   import Modify from "./modify/MyFavouritePack.js"

   Modify("some_namespace", "some_element").insertChild(myElement)
   ```

## What happens, step by step

For each name in `imports`:

1. Skip if `<generate_path>/<pack>.ts` already exists. **Delete it to regenerate.**
2. If `database/<pack>-defs.json` is missing: **rebase** the pack's UI files (strip JSONC comments, pretty-print JSON) and **scan** them (elements, controls, `extends` chains).
3. Generate the TypeScript wrapper.

If `ui/_ui_defs.json` is missing, it throws `<pack> ui_defs.json not found`.

> ⚠ Rebasing **rewrites the JSON files inside `custom/<pack>/`** (comments removed). Keep an original copy of the pack.

## Behavior of the generated `Modify`

- Same API as the core [`Modify`](../ui/modify.md): `ModifyUI` with children names typed from the analyzed pack.
- Elements are keyed by namespace and path; unknown ones throw at runtime.
- Results are cached in `MemoryModify`, so the same element returns the same object.

## Security notes

Packs are untrusted input. The analyzer validates the pack name (`[A-Za-z0-9_.-]`), keeps all reads/writes inside `custom/`, `database/` and the output folder, skips symlinks and non-regular files, ignores prototype-pollution keys, and escapes every generated string with `JSON.stringify`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Invalid ui_analyzer import: '...'` | Use only letters, digits, `_`, `.`, `-` in the `imports` name |
| `ui_defs.json not found` | Check `custom/<pack>/ui/_ui_defs.json` exists |
| Types out of date | Delete `database/<pack>-defs.json` and `<generate_path>/<pack>.ts`, run again |
| Pack file changes ignored | Same: the analyzer never overwrites existing output |
