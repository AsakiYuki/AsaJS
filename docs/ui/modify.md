---
title: Modifying Vanilla UI
---

# Modifying Vanilla UI

`Modify(namespace, element)` returns a `ModifyUI` for an element that **already exists** in the game (or in an analyzed third-party pack). It emits JSON-UI `modifications` instead of redefining the element.

```javascript
import { Modify, Label } from "asajs"

Modify("start", "start_screen_content").insertChild(Label({ text: "Hi" }))
```

- Both arguments are **typed**: the namespace is autocompleted, and the element list narrows to that namespace.
- An unknown namespace or element throws (`Namespace 'x' does not exist` / `Element 'y' does not exist in namespace 'x'`).
- Calling `Modify()` twice with the same arguments returns the **same** object, so you can modify one element from several files.
- The output goes to the vanilla file path (e.g. `build/ui/start_screen.json`), not into `uiBuildFolder`.

`ModifyUI` extends `UI`, so everything from [Creating Elements](./elements.md) (`addBindings`, `addVariables`, `setProperties`, ...) also works; those values are written next to the `modifications`.

## Child controls

In the methods that take `where`, the type of `where` is the union of that element's existing child names.

| Method | Effect |
|---|---|
| `insertChild(child, props?, name?)` | Same as `insertFrontChild` |
| `insertFrontChild(child, props?, name?)` | Insert at the front of `controls` |
| `insertBackChild(child, props?, name?)` | Insert at the back |
| `insertAfterChild(where, child, props?, name?)` | Insert after control `where` |
| `insertBeforeChild(where, child, props?, name?)` | Insert before control `where` |
| `replaceChild(where, child, props?, name?)` | Replace control `where` |
| `removeChild(name)` | Remove a control |

```javascript
const ui = Modify("start", "start_screen_content")

ui.insertBackChild(banner, { layer: 10 }, "my_banner")
ui.insertAfterChild("play_button", spacer)
ui.removeChild("realms_button")
```

## Bindings

| Method | Effect |
|---|---|
| `insertBindings(...b)` / `insertFrontBindings(...b)` | Insert at the front of `bindings` |
| `insertBackBindings(...b)` | Insert at the back |
| `removeBinding(binding)` | Remove the binding matching `binding` |

Binding items accept [expressions](../advanced/bindings.md) just like `addBindings`.

## Button mappings

| Method | Effect |
|---|---|
| `insertButtonMappings(...m)` / `insertFrontButtonMappings(...m)` | Insert at the front |
| `insertBackButtonMappings(...m)` | Insert at the back |
| `removeButtonMapping(mapping)` | Remove the matching mapping |

## Clearing arrays

```javascript
ui.clearArray(ArrayName.CONTROLS)  // "controls": []  (wipes every child)
ui.clearVariables()                // "variables": []
```

`ArrayName` values: `controls`, `bindings`, `button_mappings`, `anims`.

## Raw modifications

For anything not covered above (`move_*`, `swap`, ...), push a raw item:

```javascript
import { ArrayName, Operation } from "asajs"

ui.addModifications({
	array_name: ArrayName.CONTROLS,
	operation: Operation.MOVE_FRONT,
	control_name: "some_control",
})
```

`Operation` values: `insert_back`, `insert_front`, `insert_after`, `insert_before`, `move_back`, `move_front`, `move_after`, `move_before`, `swap`, `remove`, `replace`.

## Tips

- Order matters: modifications are applied in the order you call them.
- Pass a stable `name` as the third argument when other code needs to reference the inserted control.
- To change a vanilla element's own properties rather than its children, use `setProperties()` on the `ModifyUI`.
