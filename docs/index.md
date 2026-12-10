---
title: AsaJS Documentation
---

# AsaJS Documentation

**AsaJS** is an ESM framework (TypeScript or JavaScript) for building **JSON-UI** resource packs for Minecraft: Bedrock Edition in code, instead of hand-writing thousands of lines of JSON.

## Contents

### Guide
| Page | What it covers |
|---|---|
| [Getting Started](./guide/getting-started.md) | Install, project layout, Hello World, the build lifecycle |
| [Configuration](./guide/configuration.md) | `asajs.config.js`, every option, CLI flags |
| [Build & Install](./guide/build-install.md) | Output files, linking into the game, auto-enable, `API.onBuildFinish` |

### UI
| Page | What it covers |
|---|---|
| [Creating Elements](./ui/elements.md) | `Panel`/`Label`/..., properties, children, variables, bindings, button mappings, factories, extends |
| [Modifying Vanilla UI](./ui/modify.md) | `Modify()`: insert, replace and remove controls, bindings and button mappings in the game's own UI |
| [Animations](./ui/animations.md) | `Animation`, keyframes, smart animation modes |

### Tutorials
| Page | What it covers |
|---|---|
| [Adding HUD Elements](./tutorials/adding-hud-elements.md) | Add images and labels to the HUD with `Modify("hud", "root_panel")` |
| [Aseprite Animations](./tutorials/aseprite-animations.md) | Play an Aseprite sprite sheet with `AsepriteFlipBookKeyframe` |
| [Buttons and Toggles](./tutorials/buttons-and-toggles.md) | Vanilla buttons, toggles, hover text and click animations |
| [Dynamic Content Generation](./tutorials/dynamic-content-generation.md) | Factories and grids |
| [Modifying Server Forms](./tutorials/modifying-server-forms.md) | Custom action and modal forms that don't overlap vanilla |
| [Preserve Title Texts](./tutorials/preserve-title-texts.md) | A reusable label that keeps title text containing a keyword |
| [Type Conversion](./tutorials/type-conversion.md) | String, number, float and boolean conversions in bindings |

### Advanced
| Page | What it covers |
|---|---|
| [Binding Expressions](./advanced/bindings.md) | Write `[ ... ]` instead of raw Bedrock bindings; built-in and custom functions |
| [Naming & Obfuscation](./advanced/naming-obfuscation.md) | Namespaces, random names, `s()` / `bs()` / `vs()`, `--debug` |
| [UI Analyzer](./advanced/ui-analyzer.md) | Generate typed `Modify()` code for third-party packs |

### Reference
| Page | What it covers |
|---|---|
| [API Reference](./reference/api-reference.md) | Quick lookup of every export |

### Development
| Page | What it covers |
|---|---|
| [Contributing](./development/contributing.md) | Source layout, commands, generators, code rules |

## Core ideas

1. **Every element is a `UI` object.** `Panel()`, `Label()`, `Image()` and friends return a `UI`; you attach children, bindings and animations with method chaining.
2. **Creating an element registers it.** Each `UI` and `AnimationKeyframe` adds itself to an in-memory registry in its constructor. There is no `build()` call.
3. **The build runs when the process ends.** AsaJS hooks `process.on("beforeExit")` and writes the JSON to `build/` after your script finishes. **Do not call `process.exit()`** in your own code.
4. **Two ways to change the UI:**
   - Create **new** elements (`Panel`, `Label`, ...) and attach them somewhere.
   - **Modify** existing game elements with `Modify("namespace", "element")`, which emits JSON-UI `modifications`.
5. **Typed.** All vanilla namespaces and elements are typed, so `Modify("start", "start_screen_content")` autocompletes.

## Quick example

```javascript
import { Anchor, Label, Modify } from "asajs"

const label = Label({
	text: "Hello World from my Custom UI!",
	shadow: true,
	anchor: Anchor.TOP_MIDDLE,
	offset: [0, 10],
})

Modify("start", "start_screen_content").insertChild(label)
```

Run the file: AsaJS writes the pack to `build/`, links it into the game's `development_resource_packs`, and enables it (depending on your config). See [Getting Started](./guide/getting-started.md).
