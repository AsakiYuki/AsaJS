---
title: "Tutorial: Dynamic Content Generation"
---

# Tutorial: Dynamic Content Generation

**Level: intermediate.** AsaJS version of the Bedrock Wiki tutorial [Dynamic Content Generation](https://wiki.bedrock.dev/json-ui/dynamic-content-generation).

Factories and grids generate UI elements when you do not know beforehand how many you need. You should know the basics of JSON-UI bindings and collections, and how to [add elements to a screen](./adding-hud-elements.md).

## Factories

A factory generates the controls named in `control_name` (one control) or `control_ids` (several). In AsaJS, build it with `Factory(name)` and attach it with `setFactory`:

| Method | JSON-UI |
|---|---|
| `Factory(name)` | `factory.name` |
| `.setControl(element)` | `control_name` |
| `.setControlId(key, element)` / `.setControlIds(...)` | `control_ids` |
| `.setMaxChildrenSize(n)` | `max_children_size` |

`setControl` and `setControlId(s)` are mutually exclusive. The factory must live in a container that supports collections, like `StackPanel` or `CollectionPanel`. It is invoked by overriding `#collection_length`.

### Using `control_name`

`#collection_length` is an **int**: the number of elements to generate. Here the server sends the title `Count:3` and we generate 3 apples:

```javascript
import { Factory, Image, Modify, StackPanel } from "asajs"

const hudApple = Image({ texture: "textures/items/apple", size: [32, 32] })

const appleFactory = StackPanel({ size: ["100%cm", "100%c"] })
	.setFactory(Factory("hud_apple_factory").setControl(hudApple))
	.addBindings(
		{ binding_name: "#hud_title_text_string", binding_name_override: "#count" },
		{
			// "Count:3" - "Count:" = "3", + 0 makes it a number (0 if empty)
			source_property_name: "[ #count - 'Count:' + 0 ]",
			target_property_name: "#collection_length",
		},
	)

Modify("hud", "root_panel").insertChild(appleFactory)
```

The bindings fetch the title into `#count`, strip the `Count:` prefix to get the int, and override `#collection_length` with it.

### Using `control_ids`

`#collection_length` is then an **array of strings**: the keys of `control_ids`, generated in that order. JSON-UI cannot build arrays, so pre-define some in `property_bag` and choose one:

```javascript
const hudLabel = Label({ text: "Apple!", shadow: true })

const factory = Factory("hud_apple_factory").setControlIds(
	{ name: "apple", element: hudApple },
	{ name: "label", element: hudLabel },
)

const choice = StackPanel({
	size: ["100%cm", "100%c"],
	"#list1": ["apple", "label"], // pre-defined arrays go to property_bag
	"#list2": ["label", "apple"],
})
	.setFactory(factory)
	.addBindings(
		{ binding_name: "#hud_title_text_string", binding_name_override: "#choice" },
		{
			// builds "#list1" or "#list2" from the title "1" / "2"
			source_property_name: "('#list' + #choice)",
			target_property_name: "#collection_length",
		},
	)
```

`('#list' + #choice)` is deliberately written in raw Bedrock syntax: it builds a binding *name* at runtime, which a `[ ... ]` expression is not meant to do.

> **Check before relying on it.** AsaJS currently writes `control_ids` values as `"key@namespace.name"`, while vanilla uses `"key": "@namespace.name"`. Verify the generated JSON in game before using `control_ids`.

### Factories for server forms

Vanilla `"type": "factory"` elements are invoked by the engine and their names must not change. To extend one, modify it instead. See [Modifying Server Forms](./modifying-server-forms.md).

## Grids

A grid generates and arranges elements from a template (`grid_item_template`).

| Property | Meaning |
|---|---|
| `grid_dimensions` | `[columns, rows]`: generates at most columns x rows elements |
| `grid_item_template` | Reference to the control to generate |
| `grid_rescaling_type` | `none`, `horizontal` or `vertical` |
| `maximum_grid_items` | Max elements (binding: `#maximum_grid_items`) |
| `grid_position` | `[row, column]` of a control inside a grid |

> **Warning:** avoid `grid_rescaling_type: "vertical"`; it may crash the game.

Grids default to `["100%c", "100%c"]`. Keep the height dynamic (`100%c`); a fixed height causes overlaps or gaps.

### Fixed dimensions

Do not override `size` here, or elements may spill outside the grid.

```javascript
import { Grid } from "asajs"

const appleGrid = Grid({
	grid_dimensions: [3, 3],
	grid_item_template: hudApple.toString().slice(1), // "namespace.name", no "@"
})
```

### Overriding `#maximum_grid_items`

The column count is `floor(grid width / template width)`, so set a width, use `horizontal` rescaling, and override `#maximum_grid_items`:

```javascript
const dynamicGrid = Grid({
	size: [160, "100%c"], // floor(160 / 32) = 5 columns
	grid_item_template: hudApple.toString().slice(1),
	grid_rescaling_type: "horizontal",
}).addBindings(
	{ binding_name: "#hud_title_text_string", binding_name_override: "#count" },
	{
		source_property_name: "[ #count - 'Count:' + 0 ]",
		target_property_name: "#maximum_grid_items",
	},
)
```

With the title `Count:15` this generates 15 apples in rows of 5.

### Grid position

To place controls by hand, set `grid_position` as `[row, column]` through the per-child properties of `addChild`:

```javascript
const manualGrid = Grid({
	size: ["100%c", "100%c"], // define explicitly to avoid layout issues
	grid_dimensions: [2, 2],
})
	.addChild(hudApple, { grid_position: [0, 0] })
	.addChild(hudApple, { grid_position: [1, 1] })
```

## Useful information

- With a collection, factories and grids index generated elements automatically.
- Generated elements can read outside bindings via `source_control_name`, but outside elements cannot read bindings of generated elements.
- Invisible elements inside a grid still take up space.
- Animations linked with `next` inside grids can look bugged: after the first one, the duration is divided among the grid elements. Only `flip_book` is exempt.
