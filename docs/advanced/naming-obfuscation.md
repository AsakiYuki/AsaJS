---
title: Naming & Obfuscation
---

# Naming & Obfuscation

Every element lives in a **namespace**, which is one JSON-UI file: `<buildFolder>/<uiBuildFolder>/<namespace><fileExtension>` (default `build/asajs/<namespace>.json`).

## Two modes

Behavior is decided by `compiler.obfuscateStringName` (and `--debug`):

| | `obfuscateStringName: false` (default) or `--debug` | `obfuscateStringName: true` |
|---|---|---|
| Element name | your `name`, else a random string | always random |
| Namespace | your `namespace`, else `SetDefaultNamespace()` value, else random from the pool | always random from the pool |
| Per-element opt-out | n/a | pass `allowObfuscate = false` as the last argument to keep your names |

```javascript
// default config: stays "hud_title" in namespace "my_pack"
Label({ text: "x" }, "my_pack", "hud_title")

// obfuscation on, but keep this one readable
Label({ text: "x" }, "my_pack", "hud_title", false)
```

## Random strings

`compiler.allowRandomStringName`:

- `true` (default): genuinely random strings.
- `false`: deterministic names built from one per-run id: `<id>_string_1`, `<id>_binding_1`, `<id>_variable_1`, `<id>_namespace_1`. The `<id>` itself is random per run, so for fully stable output prefer `--debug` with explicit names.

`--debug` sets both obfuscation and random naming off.

`forceRandomStringLength` forces the length of every random string; `namespaceCount` sets how many namespaces (files) the pool contains (default 15).

## Stable references: `s()`, `bs()`, `vs()`

When obfuscation is on, hand-written strings that must **match across files** (a binding name, a variable name, a string used in several places) should go through these helpers. The same input always returns the same obfuscated output within a run; with obfuscation off they return the input unchanged.

```javascript
import { s, bs, vs } from "asajs"

const tag = s("my_tag")           // 'x8f3k...' or "my_tag"
const bind = bs("#my_binding")    // '#k29...' or "#my_binding"
const variable = vs("$my_var|d")  // keeps the "|d" suffix: '$q1z...|d'
```

Inside expressions use `bs(#name)` / `vs($name)` ([Binding Expressions](./bindings.md)).

## Generators

For one-off random values:

| Function | Returns |
|---|---|
| `GenRandomString(length, base = 32)` | Random alphanumeric string (base ≤ 36) |
| `RandomString(length, base?, force?)` | Respects `allowRandomStringName` unless `force` |
| `RandomBindingString(length = 16, base?, force?)` | `#...` binding name |
| `RandomVariableString(length = 16, base?, force?)` | `$...` variable name |
| `RandomNamespace()` | A namespace from the pool |

## Rules and limits

- Names `namespace`, `__proto__`, `constructor`, `prototype` are rejected.
- Namespaces cannot contain `/`, `\` or `..` (they become file names).
- All elements sharing a namespace go to the same file; two elements with the same namespace and name overwrite each other (the later one wins).
- A name containing `/` creates a non-extendable element (usable only through a path, not `@`).

## Release checklist

1. `obfuscateStringName: true`, `allowRandomStringName: true`.
2. Route every shared literal through `s()` / `bs()` / `vs()`.
3. Build **without** `--debug`.
