---
title: "Tutorial: Preserve Title Texts"
---

# Tutorial: Preserve Title Texts

**Level: intermediate.** AsaJS version of the Bedrock Wiki tutorial [Preserve Title Texts](https://wiki.bedrock.dev/json-ui/preserve-title-texts).

Titles, subtitles and scoreboards are a common way to send data to the UI. But you usually want an element to react only to **specific** data, not every `/title` command. This builds a reusable label that listens for a keyword, saves the text that carries it, and keeps showing it.

Each instance keeps its own memory in a `property_bag`, so you can use it several times on one screen without conflicts.

## The code

A hidden `data_control` panel does the logic; the visible label only reads from it.

```javascript
import { Label, Modify, Panel } from "asajs"

const KEYWORD = "update"

const dataControl = Panel({
	size: [0, 0],
	"#preserved_text": "", // goes to property_bag: this instance's own memory
}).addBindings(
	{ binding_name: "#hud_title_text_string" },
	{
		// when this panel's visibility changes, save the current title
		binding_name: "#hud_title_text_string",
		binding_name_override: "#preserved_text",
		binding_condition: "visibility_changed",
	},
	{
		// "flicker" visible for one frame only for a NEW title that has the keyword
		source_property_name: `[ #hud_title_text_string != #preserved_text && contains(#hud_title_text_string, '${KEYWORD}') ]`,
		target_property_name: "#visible",
	},
)

const preservedTitle = Label({ text: "#text" })
	.addChild(dataControl, {}, "data_control")
	.addBindings({
		source_control_name: "data_control", // read from the child
		source_property_name: `[ #preserved_text - '${KEYWORD}' ]`, // drop the keyword
		target_property_name: "#text",
	})

Modify("hud", "root_panel").insertChild(preservedTitle)
```

Send `/title @s title update Hello` and the label shows `Hello`, and keeps showing it after the title disappears.

## How it works

**`data_control`** (the hidden panel):

- `#preserved_text` in the property bag is local to each instance. This is what makes the component reusable (older methods used global variables).
- The `visibility_changed` binding copies the current title into `#preserved_text` whenever the panel's visibility changes.
- The `#visible` condition is true only when both hold:
  - the incoming title differs from the saved one (so it doesn't re-run on the same title);
  - the incoming title contains the keyword. `contains(a, b)` is an AsaJS built-in, replacing the raw `not ((a - b) = a)` form.
- When the panel becomes visible, the text is saved, and the condition immediately turns false again.

**The label** reads `#preserved_text` from `data_control` and subtracts the keyword so only the payload is shown.

See [Binding Expressions](../advanced/bindings.md) for the full syntax.

## Notes

- Give `data_control` a fixed name (`addChild(child, props, "data_control")`) so `source_control_name` can find it.
- The `[ ... ]` expressions compile to extra helper bindings; this is expected. To see the final JSON, check `build/asajs/`.
- This is a direct port of the wiki technique; test the behaviour in game.
