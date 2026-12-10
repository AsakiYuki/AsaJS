---
title: "Tutorial: Modifying Server Forms"
---

# Tutorial: Modifying Server Forms

**Level: intermediate.** AsaJS version of the Bedrock Wiki tutorial [Modifying Server Forms](https://wiki.bedrock.dev/json-ui/modifying-server-forms).

Server forms (`ui/server_form.json`) are shared by every add-on, so your custom form must not overlap with the normal one or with other packs' forms. The trick: your form shows only when the form title contains a keyword, and the vanilla form hides itself when it does.

## Action form (`long_form`)

### 1. Add a factory to `main_screen_content`

The factory name **must** be `server_form_factory`: it is bound to the data the game gives to `long_form`. The control holding it can have any name. Put it in a single main panel that holds all your forms, instead of adding one factory per form.

### 2. Define the panel and the custom form

The panel reads `#title_text` once; its child reads it from the parent. The child is visible only when the title **contains** the keyword. In a `[ ... ]` expression, `(#title_text - 'x') != #title_text` means "the title contains `x`".

```javascript
import { Factory, Image, Modify, Panel } from "asajs"

const TITLE = "wiki_form:" // what the title must contain

const customLongForm = Image({
	texture: "textures/items/apple", // any element, an apple for simplicity
	size: [32, 32],
}).addBindings({
	source_control_name: "our_long_form_panel", // parent that holds #title_text
	source_property_name: `[ (#title_text - '${TITLE}') != #title_text ]`,
	target_property_name: "#visible",
})

// A fixed name (allowObfuscate = false) so source_control_name can find it
const longFormPanel = Panel({}, undefined, "our_long_form_panel", false)
	.addBindings({ binding_name: "#title_text" })
	.addChild(customLongForm)

const factory = Factory("server_form_factory").setControlId("long_form", longFormPanel)

Modify("server_form", "main_screen_content").insertBackChild(Panel().setFactory(factory))
```

### 3. Hide the normal form

Without this, your form overlaps the vanilla one. Add the same binding to the vanilla `long_form`, with the condition inverted:

```javascript
Modify("server_form", "long_form").insertBackBindings(
	{ binding_name: "#title_text" },
	{
		source_property_name: `[ (#title_text - '${TITLE}') == #title_text ]`,
		target_property_name: "#visible",
	},
)
```

You can support several forms by chaining subtractions: `(#title_text - 'form_1' - 'form_2' - 'form_3')`.

Now titles containing `wiki_form:` show the apple and hide the normal form.

## Modal form (`custom_form`)

Modal forms are called **custom forms** in `server_form.json`. Same idea, with `custom_form` as the control id and `Modify("server_form", "custom_form")` for the vanilla one. The same factory can serve both:

```javascript
const customFormPanel = Panel({}, undefined, "our_custom_form_panel", false)
	.addBindings({ binding_name: "#title_text" })
	.addChild(
		Image({ texture: "textures/items/apple", size: [32, 32] }).addBindings({
			source_control_name: "our_custom_form_panel",
			source_property_name: `[ (#title_text - '${TITLE}') != #title_text ]`,
			target_property_name: "#visible",
		}),
	)

const factory = Factory("server_form_factory")
	.setControlId("long_form", longFormPanel)
	.setControlId("custom_form", customFormPanel)

Modify("server_form", "main_screen_content").insertBackChild(Panel().setFactory(factory))

Modify("server_form", "custom_form").insertBackBindings(
	{ binding_name: "#title_text" },
	{
		source_property_name: `[ (#title_text - '${TITLE}') == #title_text ]`,
		target_property_name: "#visible",
	},
)
```

## Notes

- Create the `Modify(..., "main_screen_content")` factory **once** per pack. A second control with the same factory name is possible, but give it a different control name.
- Pass a name with `allowObfuscate = false` to `Panel()` whenever another element reads it through `source_control_name`.
- **Check before relying on it.** AsaJS currently writes `control_ids` values as `"long_form@namespace.name"`, while vanilla uses `"long_form": "@namespace.name"`. Check the generated `build/asajs/*.json` in game.
