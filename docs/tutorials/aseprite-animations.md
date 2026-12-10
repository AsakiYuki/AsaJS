---
title: "Tutorial: Aseprite Animations"
---

# Tutorial: Aseprite Animations

AsaJS version of the Bedrock Wiki tutorial [Aseprite Animations](https://wiki.bedrock.dev/json-ui/aseprite-animations).

## Introduction to Aseprite

[Aseprite](https://www.aseprite.org/) is a paid pixel art application. [LibreSprite](https://libresprite.github.io/) is a free fork of its last open-source version, and this tutorial works with both.

## Creating an animation in Aseprite

Suppose you have frames `frameimage1.png` ... `frameimage5.png`. Import the first image; Aseprite detects the others and builds the animation.

To export, press `Ctrl + E` (or **File → Export to Sprite Sheet**), then in the output settings:

1. Select the **Output file** (the sprite sheet image).
2. Select **JSON Data**, and set its format to **Array** (not Hash), or the export will not work.

You now have a sprite sheet image and a JSON file. They must share the same name, with different extensions.

## Using it in AsaJS

`aseprite_flip_book` only works on the `uv` property of an `image` element. Create the keyframe with `AsepriteFlipBookKeyframe` and reference it from `uv`:

```javascript
import { AsepriteFlipBookKeyframe, Image, Modify } from "asajs"

const flipBook = AsepriteFlipBookKeyframe({ initial_uv: [0, 0] })

const sprite = Image({
	texture: "textures/wiki/ui/my_sprite_file", // path without the extension
	uv_size: [32, 32], // size of ONE frame
	uv: flipBook.toString(), // "@namespace.name"
})

Modify("hud", "root_panel").insertChild(sprite)
```

The output matches the wiki:

```json
{
	"image_element": {
		"type": "image",
		"texture": "textures/wiki/ui/my_sprite_file",
		"uv_size": [32, 32],
		"uv": "@example_namespace.image_uv_animation"
	},
	"image_uv_animation": {
		"anim_type": "aseprite_flip_book",
		"initial_uv": [0, 0]
	}
}
```

- `texture` is the path of the exported files **without** the extension.
- `uv_size` is the width and height of a single frame.
- Pass `flipBook.toString()`, not the keyframe object: the object would be written inline instead of as an `@` reference.

See [Animations](../ui/animations.md) for the other keyframe types.
