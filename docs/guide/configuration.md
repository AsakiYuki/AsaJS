---
title: Configuration
---

# Configuration

AsaJS reads `asajs.config.js` from the current working directory. If it doesn't exist, it is generated from a template. The file must export an object named `config`:

```javascript
import { RandomBindingString } from "asajs"

/**
 * @type {import('asajs/config.d.ts').Config}
 */
export const config = {
	packinfo: {
		name: "AsaJS",
		description: "Create your Minecraft JSON-UI resource packs using JavaScript.",
		version: [1, 0, 0],
	},
	compiler: {
		enabled: true,
		autoImport: true,
		autoEnable: true,
		importToPreview: false,
		obfuscateStringName: false,
		allowRandomStringName: true,
		forceRandomStringLength: 16,
	},
	ui_analyzer: {
		enabled: false,
		generate_path: "src/modify",
		imports: [],
	},
}
```

Every section is **optional**.

## `compiler`

| Option | Type | Default | Meaning |
|---|---|---|---|
| `enabled` | boolean | `false` (template sets `true`) | Enable the build. If `false` and no `--build` flag, **nothing is written**. |
| `autoImport` | boolean | `false` if missing (template: `true`) | Link the build folder into the game's `development_resource_packs`. |
| `autoEnable` | boolean | `false` | Add the pack to `global_resource_packs.json` (turns it on). If `false`, the pack is **removed** from that file. |
| `importToPreview` | boolean | `false` | Target **Minecraft Preview** instead of the release. |
| `gdkUserId` | string (digits) | — | GDK only: enable the pack for this user ID only. If omitted, enabled for every user except `Shared`. Used when enabling; when disabling (`autoEnable: false`) every user folder is processed. |
| `buildFolder` | string | `"build"` | Output folder. |
| `uiBuildFolder` | string | `"asajs"` | Sub-folder (inside `buildFolder`) for JSON-UI files **you create** (not vanilla files you `Modify`). |
| `fileExtension` | string | `".json"` | Extension for generated JSON-UI files, with or without the leading dot. |
| `obfuscateStringName` | boolean | `false` | Obfuscate element / namespace / binding / variable names. See [Naming & Obfuscation](../advanced/naming-obfuscation.md). |
| `allowRandomStringName` | boolean | `true` | `true`: truly random strings. `false`: **deterministic** strings (`<id>_string_1`, ...) for stable diffs. |
| `namespaceCount` | number | `15` | Size of the namespace pool (number of JSON-UI files elements are spread over). |
| `forceRandomStringLength` | number | — | Force the length of every random string. |
| `fixInventoryItemRenderer` | boolean | `false` | For the `#item_id_aux` property-bag binding, wrap the value as `(value / 1)` to fix item rendering in inventories. |

## `packinfo`

Written to `manifest.json` (`format_version: 2`, `min_engine_version: [1, 21, 80]`).

| Option | Type | Default | Meaning |
|---|---|---|---|
| `name` | string | `"AsaJS"` | Pack name |
| `description` | string | built-in text | Pack description |
| `version` | `[major, minor, patch]` | `[4, 0, 1]` | Pack version. Changing it updates the entry in `global_resource_packs.json`. |
| `metadata` | `{ authors?, license?, url? }` | — | Copied to `manifest.metadata` |
| `subpacks` | `{ folder_name, name, memory_performance_tier }[]` | — | Copied to `manifest.subpacks` |

The pack UUIDs (header + module) are generated **once** and stored in `build/cache.json`, so the pack keeps its identity across builds.

## `ui_analyzer`

Analyzes third-party packs. See [UI Analyzer](../advanced/ui-analyzer.md).

| Option | Type | Meaning |
|---|---|---|
| `enabled` | boolean | Run the analysis step on import |
| `generate_path` | string | Output folder for the generated `<pack>.ts`. Code default: `database` |
| `imports` | string[] | Names of pack folders inside `custom/` to analyze |

## `global_variables`

An object `{ "$name": "value" }` written to `ui/_global_variables.json`:

```javascript
global_variables: {
	$my_accent: "#ff8800",
}
```

## `binding_functions`

Register **custom functions** for [binding expressions](../advanced/bindings.md#custom-functions):

```javascript
binding_functions: {
	double: x => ({ return_value: `(${x} * 2)` }),
}
```

## CLI flags

Pass them after the script name, e.g. `node index.js --debug`.

| Flag | Effect |
|---|---|
| `--debug` | Disables obfuscation and random names: your names are kept, the output JSON is readable |
| `--build` | Force a build even if `compiler.enabled` is `false` |
| `--link` | Force linking even if `autoImport` is `false` |
| `--unlink` | Remove the symlink from the game (when not building) |

Mode selection:

- **Build mode** = `--build` **or** `compiler.enabled`.
- **Link mode** = `--link` **or** `compiler.autoImport`.
- **Unlink** = `--unlink` **or** `autoImport` explicitly `false`. It only runs when the script is in neither build mode nor link mode (the logic is `build → else link → else unlink`), so `--unlink` needs `compiler.enabled` and `autoImport` both off.

## Recipes

**Development** (readable JSON, stable names):

```javascript
compiler: { enabled: true, autoImport: true, autoEnable: true }
// run: node index.js --debug
```

**Release** (hard to read back, random names):

```javascript
compiler: {
	enabled: true,
	obfuscateStringName: true,
	allowRandomStringName: true,
	forceRandomStringLength: 16,
}
```

**CI** (never touches game data):

```javascript
compiler: { enabled: true, autoImport: false, autoEnable: false }
```
