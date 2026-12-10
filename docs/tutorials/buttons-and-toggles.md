---
title: "Tutorial: Buttons and Toggles"
---

# Tutorial: Buttons and Toggles

**Level: beginner.** AsaJS version of the Bedrock Wiki tutorial [Buttons and Toggles](https://wiki.bedrock.dev/json-ui/buttons-and-toggles).

It assumes basic JSON-UI knowledge. This tutorial reuses the **vanilla** buttons and toggles through `VanillaExtendsOf(namespace, element, properties)`, which writes `name@namespace.element`. Variables such as `$button_text` go straight into the properties. See [Creating Elements](../ui/elements.md).

## Toggles

Extend `common_toggles.light_text_toggle` (from `ui/ui_template_toggles.json`):

```javascript
import { VanillaExtendsOf } from "asajs"

const toggle = VanillaExtendsOf("common_toggles", "light_text_toggle", {
	size: [64, 32],
	$button_text: "Click me!",
	$toggle_name: "wiki_toggle", // required, but no effect unless a hardcoded toggle name is used
	$toggle_view_binding_name: "wiki_toggle_state", // name used to read the toggle's data
})
```

That is a working toggle. Add it to any screen with `Modify(...)`.

A toggle can control the visibility of other elements. Read `#toggle_state` (a boolean) through `source_control_name`:

```javascript
import { Image, Modify, Panel } from "asajs"

const apple = Image({
	texture: "textures/items/apple",
	size: [16, 16],
	offset: [0, 20],
}).addBindings({
	source_control_name: "wiki_toggle_state", // the $toggle_view_binding_name
	source_property_name: "#toggle_state",
	target_property_name: "#visible",
})

Modify("hud", "root_panel").insertChild(Panel().addChild(toggle).addChild(apple))
```

## Buttons

Extend `common_buttons.light_text_button` (from `ui/ui_template_buttons.json`):

```javascript
const button = VanillaExtendsOf("common_buttons", "light_text_button", {
	size: [64, 32],
	$button_text: "Click me!",
	$pressed_button_name: "button.menu_exit", // required: any global or hardcoded button id
})
```

Clicking it exits the current screen. Buttons are mostly limited to hardcoded actions like opening a screen or a dialog.

## Hover text (content button)

For a button that shows text on hover, use a **content button** and give it the element to display through `$button_content`. This reads from `ui/ui_template_buttons.json` and `ui/ui_common.json`.

```javascript
const content = Panel()
	.addChild(Image({ texture: "textures/items/apple", size: [16, 16] }))
	.addChild(
		VanillaExtendsOf("common", "hover_text", {
			ignored: "$default_state", // hide the text unless the button is hovered
			"#hover_text": "Apple", // goes to property_bag; not localizable
		}),
	)

const hoverButton = VanillaExtendsOf("common_buttons", "light_content_button", {
	size: [18, 18],
	$button_content: content.toString().slice(1), // "namespace.name", without the "@"
	$pressed_button_name: "button.menu_exit",
})
```

`#hover_text` does not support localization; create a custom hover text if you need that.

## Play an animation on click

Use the button's `$pressed_button_name` as the animation's `play_event`:

```javascript
import { Anchor, Easing, Label, OffsetKeyframe, VanillaExtendsOf } from "asajs"

const slide = OffsetKeyframe({
	easing: Easing.LINEAR,
	duration: 2,
	from: [0, 0],
	to: [-50, 0],
	play_event: "button.example_button_id",
})

const playButton = VanillaExtendsOf("common_buttons", "light_text_button", {
	$pressed_button_name: "button.example_button_id", // same id as play_event
	$button_text: "Play Animation",
	size: [80, 20],
})

const label = Label({
	text: "Example Text",
	anchor: Anchor.TOP_RIGHT,
}).addAnimations(slide)
```

See [Animations](../ui/animations.md) for chains and smart modes.
