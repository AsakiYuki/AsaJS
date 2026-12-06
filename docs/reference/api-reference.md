---
title: API Reference
---

# API Reference

Everything below is exported from `"asajs"`.

## Element factories

`Panel`, `CollectionPanel`, `StackPanel`, `InputPanel`, `Grid`, `Screen`, `Image`, `Label`, `TooltipTrigger`, `Button`, `Toggle`, `Dropdown`, `SelectionWheel`, `EditBox`, `ScrollbarBox`, `ScrollbarTrack`, `ScrollView`, `Slider`, `SliderBox`

```typescript
(properties?, namespace?, name?, allowObfuscate?) => UI
Custom(renderer, properties?, namespace?, name?, allowObfuscate?) => UI
ExtendsOf(element, properties?, namespace?, name?, allowObfuscate?) => UI
VanillaExtendsOf(originNamespace, originName, properties?, namespace?, name?) => UI
Factory(name) => FactoryManager
```

## `UI` methods

| Method | Description |
|---|---|
| `setProperties(props)` | Merge properties |
| `setFactory(factory)` | Attach a `FactoryManager` |
| `addBindings(...b)` | Add bindings (expressions allowed) |
| `addVariables(vars)` | Add conditional variable blocks |
| `addButtonMappings(...m)` | Add button mappings |
| `addChild(child, props?, name?, cb?)` | Add a child |
| `addChilds(...{ child, properties?, name?, callback? })` | Add several children |
| `addAnimations(...a)` | Attach animations / keyframes |
| `createExtends(props?, name?, namespace?, allowObfuscate?)` | Create an `@` child element |
| `toString()` | `@namespace.name` |
| fields | `name`, `namespace`, `path`, `type`, `extend`, `extendable` |

## `ModifyUI` (from `Modify()`)

`insertChild`, `insertFrontChild`, `insertBackChild`, `insertAfterChild`, `insertBeforeChild`, `replaceChild`, `removeChild`, `insertBindings`, `insertFrontBindings`, `insertBackBindings`, `removeBinding`, `insertButtonMappings`, `insertFrontButtonMappings`, `insertBackButtonMappings`, `removeButtonMapping`, `clearArray`, `clearVariables`, `addModifications`, plus every `UI` method. See [Modifying Vanilla UI](../ui/modify.md).

## `FactoryManager`

`setControlId(name, element)`, `setControlIds(...{ name, element })`, `setControl(element)`, `setMaxChildrenSize(n)`.

## Animation

| Export | Description |
|---|---|
| `Animation` / `AnimationKeyframe` | Classes |
| `OffsetAnimation`, `SizeAnimation`, `UVAnimation`, `ClipAnimation`, `ColorAnimation`, `AlphaAnimation` | `(…keyframes) => Animation`; first arg may be a smart mode |
| `OffsetKeyframe`, `SizeKeyframe`, `UVKeyframe`, `ClipKeyframe`, `ColorKeyframe`, `AlphaKeyframe`, `WaitKeyframe`, `FlipBookKeyframe`, `AsepriteFlipBookKeyframe` | `(properties?, namespace?, name?) => AnimationKeyframe` |
| `AnimationExtendsOf(anim, props?)` | Keyframe inheriting from another |

`Animation`: `setLoop(bool)`, `at(index)`, `toString()`. `AnimationKeyframe`: `setNext(kf)`, `clearNext()`, `toString()`.

## Modify

`Modify(namespace, element) => ModifyUI`: typed for all vanilla UI. `MemoryModify`: cache of created `ModifyUI` objects keyed by file path then element.

## Binding helpers

| Export | Description |
|---|---|
| `b(expr)` | `"[expr]"` |
| `f(template)` | `"[f'template']"` |
| `ResolveBinding(cache, ...bindings)` | Compile binding items (used internally by `addBindings`) |
| `intToBin`, `binToInt` | Bit-split helpers |

## Naming

`s`, `bs`, `vs`, `GenRandomString`, `RandomString`, `RandomBindingString`, `RandomVariableString`, `RandomNamespace`, `SetDefaultNamespace`, `ClearDefaultNamespace`. See [Naming & Obfuscation](../advanced/naming-obfuscation.md).

## Utilities

| Export | Description |
|---|---|
| `Color(hex \| number)` | Returns `[r, g, b]` in 0..1; accepts `"#rgb"`, `"#rrggbb"`, `0xRRGGBB`. Invalid input prints an error and exits with code 1. |
| `GetItemByAuxID(id)` | `"minecraft:<item>"` for an item aux id, or `undefined` |
| `ItemAuxID` | Enum of item aux ids |
| `API.onBuildFinish(cb)` | Run `cb(config)` after a successful build |

## Enums

Exported from the package root: `Type`, `Anchor`, `Orientation`, `TextAlignment`, `FontType`, `FontSize`, `ClipDirection`, `McColor`, `DebugColor`, `Rotation`, `BindingType`, `BindingCondition`, `AnimType`, `Renderer`, `Easing`, `MappingType`, `Scope`, `InputModeCondition`, `TextType`, `FocusNavigationMode`, `GlobalVariables`, `ButtonId`, `CollectionName`, `Links`, `GridDimensions`, `TextboxName`, `SliderName`, `ToggleName`, `BagBinding`, `Binding`, `ItemAuxID`, `ArrayName`, `Operation`.

## Property types

`Properties` is a namespace export containing `ElementProperties` (e.g. `Properties.ElementProperties.Layout`), `ComponentProperties` and `Value` (`Variable`, `Binding`, `BindingItem`, ...), plus `TextureFileSystem`.

## Configuration types

`import type { Config } from "asajs/config.d.ts"`: see [Configuration](../guide/configuration.md).
