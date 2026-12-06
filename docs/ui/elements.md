---
title: Creating Elements
---

# Creating Elements

## Element factories

Each factory returns a `UI` object and registers it for the build.

| Factory | JSON-UI `type` |
|---|---|
| `Panel` | `panel` |
| `CollectionPanel` | `collection_panel` |
| `StackPanel` | `stack_panel` |
| `InputPanel` | `input_panel` |
| `Grid` | `grid` |
| `Screen` | `screen` |
| `Image` | `image` |
| `Label` | `label` |
| `TooltipTrigger` | `tooltip_trigger` |
| `Button` | `button` |
| `Toggle` | `toggle` |
| `Dropdown` | `dropdown` |
| `SelectionWheel` | `selection_wheel` |
| `EditBox` | `edit_box` |
| `ScrollbarBox` | `scrollbar_box` |
| `ScrollbarTrack` | `scroll_track` |
| `ScrollView` | `scroll_view` |
| `Slider` | `slider` |
| `SliderBox` | `slider_box` |
| `Custom(renderer, props)` | `custom` with the given `Renderer` |

Signature (all factories except `Custom`):

```typescript
Panel(properties?, namespace?, name?, allowObfuscate?)
Custom(renderer, properties?, namespace?, name?, allowObfuscate?)
```

```javascript
import { Panel, Label, Image, Anchor, Custom, Renderer } from "asajs"

const title = Label({ text: "Hello", shadow: true, anchor: Anchor.TOP_MIDDLE })
const icon = Image({ texture: "textures/ui/heart_full", size: [16, 16] })
const preview = Custom(Renderer.PANORAMA_RENDERER, { size: ["100%", "100%"] })
```

`namespace` and `name` are optional: whether they are honoured depends on obfuscation settings. See [Naming & Obfuscation](../advanced/naming-obfuscation.md).

## Properties

Properties are plain objects typed per element, so your editor autocompletes them. AsaJS applies a few conveniences before writing JSON:

| You write | Output |
|---|---|
| `anchor: Anchor.CENTER` | `anchor_from` and `anchor_to` both set to that value |
| `"#my_bind": 0` (key starts with `#`) | Moved into `property_bag` |
| `"$var\|d": 5` | `"$var\|default": 5` |
| `fit_to_width: true` | `"$fit_to_width": true` |

```javascript
Label({
	text: "#text",
	anchor: Anchor.TOP_MIDDLE,
	"#text": "Hello",       // → property_bag
	"$size|d": [100, 20],   // → "$size|default"
})
```

Any other `$var` key is passed through unchanged; an unknown `|type` suffix other than `d`/`default` throws `Invalid variable type`. Your input objects are never mutated.

`setProperties(props)` merges more properties later:

```javascript
const p = Panel({ size: [100, 100] }).setProperties({ layer: 5 })
```

## Children

```javascript
const root = Panel({ size: ["100%", "100%"] })
	.addChild(title, { offset: [0, 4] }, "title")  // child, per-child property overrides, name
	.addChild(icon)
```

| Method | Description |
|---|---|
| `addChild(child, properties?, name?, callback?)` | Add one child. `properties` are emitted next to the child reference (`"name@ns.child": {...}`). `name` defaults to a random string. `callback(name, parent)` runs immediately with the chosen name. |
| `addChilds(...inputs)` | Add many: each `{ child, properties?, name?, callback? }`. |

You cannot add an element to itself (throws).

## Bindings

```javascript
Label({ text: "#text" }).addBindings(
	{ source_property_name: "#hover_text", target_property_name: "#text" },
	{ source_property_name: "[ #a + #b ]", target_property_name: "#sum" }, // expression
)
```

Values wrapped in `[ ... ]` are compiled by AsaJS into the extra Bedrock bindings required; see [Binding Expressions](../advanced/bindings.md). A binding with `source_property_name` must have `target_property_name`. `binding_type` defaults to `view`. A bare `binding_collection_name` binding becomes `collection_details` (or `collection` if it has other keys).

## Variables

`addVariables` takes an object whose key is the `requires` condition:

```javascript
Panel().addVariables({
	"$pocket_screen": { "$size": [100, 20] },
	"(not $pocket_screen)": { "$size": [200, 20] },
})
// → "variables": [ { "requires": "$pocket_screen", "$size": [100,20] }, ... ]
```

## Button mappings

```javascript
Button().addButtonMappings({
	from_button_id: ButtonId.JUMP,
	to_button_id: ButtonId.JUMP,
	mapping_type: MappingType.PRESSED,
})
```

## Animations

```javascript
element.addAnimations(myAnimation, myKeyframe)
```

See [Animations](./animations.md).

## Extending elements

JSON-UI `@` inheritance:

```javascript
import { ExtendsOf, VanillaExtendsOf } from "asajs"

const base = Panel({ size: [100, 20] })
const variant = ExtendsOf(base, { size: [200, 20] })      // @ns.base with overrides
const vanilla = VanillaExtendsOf("common_buttons", "common_button_template", {})  // @common_buttons.common_button_template
```

- `ExtendsOf(element, properties?, namespace?, name?, allowObfuscate?)` — throws if the element's name contains `/` (not extendable).
- `VanillaExtendsOf(namespace, element, properties?, namespace?, name?)` — extend a vanilla element (names containing `/` are excluded by the types).
- `element.toString()` returns the reference string `@namespace.name`, so `` `${element}` `` works anywhere a control reference is expected.

## Factories

JSON-UI factories create children from data. Use `Factory(name)` and attach it with `setFactory`:

```javascript
import { Factory, StackPanel, Label } from "asajs"

const item = Label({ text: "#text" })

const factory = Factory("hud_title_text_factory")   // factory name
	.setMaxChildrenSize(10)
	.setControlIds({ name: "item_id", element: item }) // or: .setControl(item)

StackPanel().setFactory(factory)
```

`setControl()` and `setControlId()` are mutually exclusive: calling one after the other throws.

## Defaults and helpers

```javascript
import { SetDefaultNamespace, ClearDefaultNamespace, Color } from "asajs"

SetDefaultNamespace("my_pack")   // used when obfuscation is off and no namespace is passed
ClearDefaultNamespace()

Color("#ff8800")  // → [1, 0.533.., 0]   (also "#f80", or a number like 0xff8800)
```

`SetDefaultNamespace` accepts letters, digits, `_` and `-`; other input throws.

## Debugging an element

`console.log(element)` prints a coloured preview of its generated JSON (via `util.inspect`).
