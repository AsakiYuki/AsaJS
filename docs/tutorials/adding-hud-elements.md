---
title: "Tutorial: Adding HUD Elements"
---

# Tutorial: Adding HUD Elements

**Level: beginner.** In this tutorial you add your own elements to the HUD screen: the one shown most of the time while playing.

It is the AsaJS version of the Bedrock Wiki tutorial [Adding HUD Elements](https://wiki.bedrock.dev/json-ui/add-hud-elements). If you have not set up a project yet, read [Getting Started](../guide/getting-started.md) first.

## Overview

The HUD shows critical information to the player. Common reasons to add to it: pop-up text after an event, a stamina bar, a speedometer.

In raw JSON-UI you define a `control`, then use a `modification` on `root_panel` (the panel that contains nearly everything on the HUD) to insert it. In AsaJS this is two steps:

1. Create the element with `Panel()`, `Image()`, `Label()`, ... See [Creating Elements](../ui/elements.md).
2. Insert it with `Modify("hud", "root_panel").insertChild(...)`. See [Modifying Vanilla UI](../ui/modify.md).

AsaJS writes the `modifications` array for you.

## Individual elements

The code below creates an image (a black square at the top of the screen) and a label (the text "hud text" at the top-right), then inserts both into `root_panel`.

```javascript
import { Anchor, Image, Label, Modify } from "asajs"

const hudSquare = Image({
	texture: "textures/ui/Black", // vanilla texture
	anchor: Anchor.TOP_MIDDLE,
	size: [64, 64],
	offset: [0, 4],
})

const hudText = Label({
	text: "hud text",
	anchor: Anchor.TOP_RIGHT,
	offset: [-4, 4],
})

const rootPanel = Modify("hud", "root_panel")

rootPanel.insertChild(hudSquare)
rootPanel.insertChild(hudText)
```

Run it with `node index.js` (or `bun index.js`). The pack is written to `build/` and linked into the game (see [Build & Install](../guide/build-install.md)).

Notes:

- `anchor` sets both `anchor_from` and `anchor_to`.
- `Image()` / `Label()` set the `type` for you; you never write `"type": "image"`.
- `Modify()` is typed: `"hud"` and `"root_panel"` are autocompleted, and an unknown name throws.
- Calling `Modify("hud", "root_panel")` again returns the same object, so you can add to it from several files.
- Elements get generated names. Pass a name as the third argument of `insertChild(child, props, name)` if you need a fixed one. See [Naming & Obfuscation](../advanced/naming-obfuscation.md).

## Combined elements

Instead of inserting many elements into `root_panel`, group them in one panel and insert that. This keeps the vanilla UI clean and lets you move or hide everything at once.

```javascript
import { Anchor, Image, Label, Modify, Panel } from "asajs"

const hudSquare = Image({
	texture: "textures/ui/Black",
	size: [64, 64],
})

const hudText = Label({
	text: "hud text",
	anchor: Anchor.TOP_RIGHT,
	offset: [-4, 4],
})

const hudGroup = Panel({
	anchor: Anchor.TOP_MIDDLE,
	size: [64, 64],
	offset: [0, 4],
})
	.addChild(hudSquare)
	.addChild(hudText)

Modify("hud", "root_panel").insertChild(hudGroup)
```

Children are positioned relative to their parent panel, so the label above sits at the top-right of the 64x64 group, not of the screen.

## Where to insert

`insertChild` puts the element at the **front** of `controls`. Elements later in the list are drawn on top, so use `insertBackChild` to draw over vanilla elements, or `layer` to control it explicitly:

```javascript
const rootPanel = Modify("hud", "root_panel")

rootPanel.insertBackChild(hudGroup) // drawn above existing controls
rootPanel.insertChild(hudGroup, { layer: 10 }) // or set the layer
```

## Next steps

- Make the label dynamic with bindings: [Binding Expressions](../advanced/bindings.md).
- Fade or move the element: [Animations](../ui/animations.md).
