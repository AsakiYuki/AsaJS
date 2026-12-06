---
title: Animations
---

# Animations

AsaJS offers two levels:

- **Keyframes**: one JSON-UI animation entry each; you link them with `next` yourself.
- **`Animation`**: a chain of keyframes built for you, with optional "smart" shortcuts.

## Keyframes

| Factory | `anim_type` |
|---|---|
| `OffsetKeyframe` | `offset` |
| `SizeKeyframe` | `size` |
| `UVKeyframe` | `uv` |
| `ClipKeyframe` | `clip` |
| `ColorKeyframe` | `color` |
| `AlphaKeyframe` | `alpha` |
| `WaitKeyframe` | `wait` |
| `FlipBookKeyframe` | `flip_book` |
| `AsepriteFlipBookKeyframe` | `aseprite_flip_book` |

Signature: `XKeyframe(properties?, namespace?, name?)`.

```javascript
import { AlphaKeyframe, WaitKeyframe, Image, Easing } from "asajs"

const fadeIn = AlphaKeyframe({ from: 0, to: 1, duration: 0.5, easing: Easing.IN_OUT_SINE })
const hold = WaitKeyframe({ duration: 2 })

fadeIn.setNext(hold)   // chain manually; clearNext() removes the link

Image({ texture: "textures/ui/x", alpha: fadeIn }).addAnimations(fadeIn)
```

A keyframe's `toString()` is `@namespace.name`, so passing it as a property value (`alpha: fadeIn`) references the animation.

`AnimationExtendsOf(anim, properties?)` creates a keyframe that inherits (`@`) from another keyframe or animation.

## Animation chains

Factories: `OffsetAnimation`, `SizeAnimation`, `UVAnimation`, `ClipAnimation`, `ColorAnimation`, `AlphaAnimation`.

```javascript
import { AlphaAnimation } from "asajs"

const pulse = AlphaAnimation(
	{ from: 0, to: 1, duration: 0.5 },
	1,                                  // a bare number = wait for that many seconds
	{ from: 1, to: 0, duration: 0.5 },
).setLoop(true)

element.addAnimations(pulse)
```

- Arguments are keyframe property objects or numbers (a number becomes a `wait` keyframe with that duration).
- Keyframes are linked automatically (`next`).
- `setLoop(true)` links the last keyframe back to the first; `setLoop(false)` unlinks it.
- `animation.at(i)` returns the i-th keyframe controller (throws if out of range).
- `FlipBook`, `AsepriteFlipBook` and `Wait` can't be used as the animation type (constructor throws); use keyframes for those. Numbers still give you waits.
- `toString()` references the first keyframe.

## Smart animation modes

Put a mode string as the **first** argument:

| Mode | Behavior |
|---|---|
| `"none"` (default) | Nothing is filled in |
| `"frame"` | Each keyframe's `duration` is inherited from the previous one if omitted; if only `from` or only `to` is given, the other copies it |
| `"smooth"` | Same duration inheritance; each keyframe **requires** `to` and its `from` defaults to the previous `to` |
| `"smooth_loop"` | Like `smooth`, and the first keyframe's `from` defaults to the last `to`, producing a seamless loop |

```javascript
const slide = OffsetAnimation(
	"smooth",
	{ to: [0, 0], duration: 0.3 },
	{ to: [50, 0] },     // from = [0,0], duration = 0.3
	{ to: [50, 50] },    // from = [50,0], duration = 0.3
)
```

An unknown mode throws `Unknown smart animation mode`; a missing `to` in smooth modes throws `To property is required in smooth mode`.

## Where to attach

```javascript
element.addAnimations(anim1, anim2)    // adds to "anims"
```

On a vanilla element, `Modify(...).addAnimations(...)` writes a plain `anims` property on the modified element, while a raw `addModifications({ array_name: ArrayName.ANIMS, ... })` edits the existing array in place.
