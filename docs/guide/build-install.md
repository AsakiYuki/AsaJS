---
title: Build & Install
---

# Build & Install

## Output layout

```text
build/                      (compiler.buildFolder)
├─ manifest.json            pack manifest (format_version 2)
├─ pack_icon.png            copied from AsaJS if missing
├─ cache.json               UUIDs, build-key, tracked files, last gamedata path
├─ .gitignore               lists every file AsaJS generated
├─ asajs/<namespace>.json   your elements (compiler.uiBuildFolder)
└─ ui/
   ├─ _ui_defs.json         list of all generated JSON-UI files
   ├─ _global_variables.json   (only if config.global_variables is set)
   └─ <vanilla>.json        files for elements you Modify()
```

Each build first removes the files AsaJS generated previously (recorded in `cache.json` under `build-files`), then writes everything again. All paths are checked to stay inside `buildFolder`.

## Linking into the game

With `autoImport` (or `--link`), AsaJS creates a symlink/junction:

```text
<gamedata>/development_resource_packs/asajs-build-<random>  →  <project>/build
```

The key `asajs-build-<random>` is created once and stored in `cache.json`. The folder is a link, so the game reads whatever the last build wrote.

### Gamedata detection

| Platform | Locations tried, in order |
|---|---|
| Windows 10/11 | GDK: `%APPDATA%/Minecraft Bedrock[ Preview]/Users/Shared/games/com.mojang`; then UWP: `%LOCALAPPDATA%/Packages/Microsoft.MinecraftUWP_8wekyb3d8bbwe` (or `...MinecraftWindowsBeta...` for Preview)`/LocalState/games/com.mojang` |
| Linux | bedrock-on-linux GDK (`$XDG_DATA_HOME/bedrock-on-linux/compatdata/pfx/drive_c/users/steamuser/AppData/Roaming/...`); then mcpelauncher (`$XDG_DATA_HOME/mcpelauncher/games/com.mojang`, or the Flatpak path `~/.var/app/io.mrarm.mcpelauncher/data/mcpelauncher/games/com.mojang`) |
| macOS / other | Not supported; a warning is printed and nothing is linked |

If nothing is found you get `No gamedata path found, cannot link!`; the build itself still succeeds.

## Enabling the pack

- `autoEnable: true` → the pack's UUID and version are added to `minecraftpe/global_resource_packs.json` (updated if the version changed).
- `autoEnable: false` → the entry is removed.
- GDK installs have one folder per user; `gdkUserId` restricts enabling to one user, otherwise every user except `Shared` is processed.

## Unlinking

```bash
node index.js --unlink   # requires compiler.enabled: false and autoImport: false, with no --build/--link
```

Only a symlink matching `asajs-build-[a-z0-9_]+` is removed; a real folder at that path is left alone with a warning.

## Build hooks

```javascript
import { API } from "asajs"

API.onBuildFinish(config => {
	console.log("Built pack:", config.packinfo?.name)
})
```

Callbacks run after the build, linking and enabling steps, and receive the loaded config. They do not run when the build is skipped because of a parser error.

## Pack icon, manifest

`pack_icon.png`: if `build/pack_icon.png` doesn't exist, the default icon is copied. Replace it with your own to keep it (AsaJS never overwrites an existing icon).

`manifest.json` is regenerated every build from `packinfo` (see [Configuration](./configuration.md)).

## Common problems

| Problem | Cause / fix |
|---|---|
| Nothing is written | `compiler.enabled` is `false` and no `--build` flag |
| Build skipped silently | A binding expression failed to parse; scroll up for the red error |
| Pack not in game | `autoImport` off, game data path not found, or `autoEnable` off |
| Old version shows | Bump `packinfo.version` so the game refreshes `global_resource_packs.json` |
| Script exits without building | Something called `process.exit()` |
