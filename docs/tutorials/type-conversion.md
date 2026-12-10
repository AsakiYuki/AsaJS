---
title: "Tutorial: Type Conversion"
---

# Tutorial: Type Conversion

**Level: intermediate.** AsaJS version of the Bedrock Wiki tutorial [Type Conversion](https://wiki.bedrock.dev/json-ui/type-conversion).

Some properties accept only specific types, so data often needs converting (string to number and back). In AsaJS you rarely write the conversion by hand:

- `f'...#{ expr }...'` is a **string template**; the result is always a string, so it does the number-to-string step for you.
- `new(expr)` stores `expr` in its own helper binding, which forces the value to be computed (and converted) before it is used.

Both live inside `[ ... ]` expressions. See [Binding Expressions](../advanced/bindings.md). The `f("...")` helper from `asajs` is shorthand for `[f'...']`.

## String to number

Doing arithmetic with a string (except `+`) turns it into a number. Wrap it in `new()` and put it in a template:

```javascript
import { Label, Modify } from "asajs"

const label = Label({
	text: "#text",
	"#str": "10", // property_bag
}).addBindings({
	source_property_name: "[ f'Result: #{new(0 + #str)}' ]",
	target_property_name: "#text",
})

Modify("hud", "root_panel").insertChild(label)
```

AsaJS generates the helper binding for `0 + #str` and the final `'Result: ' + ...` binding.

Notes:

- Alphanumeric strings like `a123` do not become `123`.
- Adding a string and a float (`'abc' + 1.2`) produces nothing.
- Floats cannot be displayed directly (see below).
- In recent Minecraft versions `#str * 1` and `#str * #float` no longer work. `0 + #str` (used above) still does.

## Number to string

A template already converts numbers to strings:

```javascript
import { Label, f } from "asajs"

Label({ text: "#text", "#num": 10 }).addBindings({
	source_property_name: f("Result: #{#num}"),
	target_property_name: "#text",
})
```

You cannot combine a string and a float; it produces nothing.

## Float to string

There is no float-to-number step: floats already are numbers, but a float cannot be put in a string directly. Use `int(value, digits)` to drop the decimal part first. `digits` is the maximum number of integer digits (1 to 9) and must be a literal number:

```javascript
Label({ text: "#text", "#float": 6.7 }).addBindings({
	source_property_name: "[ f'Result: #{int(#float, 2)}' ]",
	target_property_name: "#text",
})
```

`6.7` shows `6`, `-45.5` shows `-45` (truncated toward zero, not rounded). Values with more digits than `digits` are not supported.

`int` generates one chain of comparisons per digit, so keep `digits` as small as you can. To keep the decimal part, scale the value first, for example `int(#float * 100, 5)`, then split it into whole and fraction yourself.

## Boolean to number

Arithmetic between booleans and numbers gives a number: `true` is `1`, `false` is `0`. The boolean can be any expression that evaluates to a boolean.

```javascript
Label({ text: "#text", "#bool": true, "#other": false }).addBindings({
	source_property_name: "[ f'Result: #{new(#bool + #other)}' ]",
	target_property_name: "#text",
})
```
