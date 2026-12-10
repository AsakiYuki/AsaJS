---
title: Binding Expressions
---

# Binding Expressions

Bedrock bindings only understand a tiny arithmetic language, so real logic means chains of helper bindings. AsaJS lets you write an **expression inside `[ ... ]`** and generates those helper bindings for you.

```javascript
Label({ text: "#text", "#a": 3, "#b": 5 }).addBindings({
	source_property_name: "[ #a >= #b ]",
	target_property_name: "#text",
})
```

Any `source_property_name` that starts with `[` and ends with `]` is compiled. Other values are passed through untouched. The same works in `Modify().insertBindings(...)`.

## Helpers

```javascript
import { b, f } from "asajs"

b("#a + #b")          // "[#a + #b]"
f("Score: #{#score}") // "[f'Score: #{#score}']"   (string template)
```

## Syntax

| Feature | Example | Notes |
|---|---|---|
| Variables | `#health`, `$size` | Binding (`#`) and variable (`$`) names |
| Numbers | `10`, `1e3`, `0xFF`, `0b101`, `0o17` | Radix and exponent forms are normalized to decimal |
| Strings | `'hello'` | Single quotes only |
| Arithmetic | `+ - * / %` | `%` generates a helper binding |
| Comparison | `== != > < >= <=` | `==` → `=`, `!=` → `not (a = b)` |
| Logic | `&&  \|\|  !` | → `and`, `or`, `not` |
| Unary | `-x`, `+x` | `-x` → `(0 - x)` |
| Ternary | `#c ? #a : #b` | Each of the three parts **must contain a binding** |
| Grouping | `( ... )` | |
| Calls | `abs(#x)` | Function names are case-insensitive |
| Templates | `f'Hp: #{#hp}/#{#max}'` | `#{ ... }` can hold any expression, including nested templates |

Helper bindings are **cached** per element, so repeating the same expression or function call does not generate duplicates.

An unquoted bare word such as `hello` is treated as a string literal and prints a warning; quote it (`'hello'`).

### Errors

Syntax errors print a caret pointing at the problem, set `Parser.hasError`, and the **whole build is skipped**. Nesting deeper than 128 levels is rejected.

## `source_control_name`

If a binding has `source_control_name`, every variable in the expression is read from that control: AsaJS emits a mapping binding per variable (`source_property_name: <var>`, `source_control_name: <control>` → a fresh target) and uses the mapped names in the expression.

```javascript
.addBindings({
	source_control_name: "slider",
	source_property_name: "[ #slider_value * 2 ]",
	target_property_name: "#doubled",
})
```

## Built-in functions

| Function | Meaning |
|---|---|
| `abs(n)` | Absolute value |
| `negabs(n)` | Negative absolute value (`-abs(n)`) |
| `sqrt(n)` | Square root (iterative; negative input yields `-1`) |
| `vector_length(x, y, z)` | √(x² + y² + z²) |
| `new(expr)` | Store `expr` in a fresh binding and return it |
| `int(x, digits)` | Truncate a float toward zero; `digits` (1-9, a literal) is the max number of integer digits. `int(6.7, 1)` is `6`, `int(-45.5, 2)` is `-45` |
| `bind(value, bait)` | Re-evaluate `value` whenever `bait` changes |
| `cache_value(cache, override, is_read)` | `is_read ? cache : override` |
| `strlen(str)` | String length (`str` must contain a binding) |
| `contains(str, sub)` | `true` if `sub` occurs in `str` |
| `not_contains(str, sub)` | Negation of `contains` |
| `starts_with(str, prefix)` | Prefix test; resolved at compile time when both are literals |
| `str_slice(str, start, end?)` | Substring; `start`/`end` must be numbers or bindings |
| `translatable(key)` | `'%' + key` (localization lookup) |
| `bs(#name)` | Obfuscated version of a binding name (see [Naming](./naming-obfuscation.md)) |
| `vs($name)` | Obfuscated version of a variable name |

Functions with missing required arguments throw `Function 'x' requires at least N argument(s)`; an unknown function reports `Function not found!`.

```javascript
f("Name length: #{strlen(#name)}")
b("#hp > 0 ? #hp : 0")   // ternary operands each need a binding or the build errors
```

## Custom functions

Declare them in `asajs.config.js`:

```javascript
import { RandomBindingString } from "asajs"

export const config = {
	binding_functions: {
		// receives expression strings, returns the replacement expression
		double: x => ({ return_value: `(${x} * 2)` }),

		// can also create helper bindings
		square: x => {
			const tmp = RandomBindingString()
			return {
				generate_bindings: [{ source_property_name: `(${x} * ${x})`, target_property_name: tmp }],
				return_value: tmp,
			}
		},
	},
}
```

Use them like built-ins: `[ double(#hp) + square(#x) ]`. A custom function with the same name as a built-in **replaces** it. Generated bindings go through the same compiler, so they may use `[ ... ]` expressions too.

## Integer ↔ bit helpers

`intToBin(input)` and `binToInt(binding)` (exported from `asajs`) return `{ ret, bindings }`: a base binding name and helper bindings (`GenBinding` items with `source` / `target`). `intToBin` currently emits only the sign bit (`ret0`); `binToInt` rebuilds an integer from `ret0` (sign) and `ret1`..`ret31`. They are low-level and experimental; the returned bindings are not `BindingItem`s, so convert them yourself before `addBindings`.

## Known limits

- Ternaries and string tricks (`contains`, `starts_with`, `str_slice`) rely on Bedrock string-formatting behavior, so test them in game.
- `<<` / `>>` are tokenized but not parsed as operators.
