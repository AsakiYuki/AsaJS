import { bs, RandomBindingString, RandomString, ResolveBinding, vs } from "../../components/Utils.js"
import { Binding, BindingItem, Variable } from "../../types/properties/value.js"
import { bindingFunctions } from "../Configuration.js"
import { isBinding, isHasBinding, isNumber, isString, isVariable } from "./Checker.js"
import { Expression, GenBinding } from "./types.js"

type CallbackRet = {
	genBindings?: GenBinding[]
	doNotAddParentesis?: boolean
	value: Expression
}
type Callback = (...args: Expression[]) => CallbackRet

export const FunctionMap = new Map<string, Callback>()

function formatSliceBound(bound: string, prefixLen: number, label: string): string {
	if (isBinding(bound)) return `('%.' + (${prefixLen} + ${bound}) + 's')`
	if (isNumber(bound)) return `'%.${+bound + prefixLen}s'`
	throw new Error(`Invalid ${label}`)
}

function requireArgs(name: string, args: (Expression | undefined)[], min: number) {
	for (let i = 0; i < min; i++) {
		if (args[i] === undefined || args[i] === "") {
			throw new Error(`Function '${name}' requires at least ${min} argument(s)`)
		}
	}
}

export const defaultFunctions: Record<string, Callback> = {
	abs: number => {
		requireArgs("abs", [number], 1)
		const target = RandomBindingString()
		return {
			genBindings: [{ source: `((-1 + (${number} > 0) * 2) * ${number})`, target }],
			value: target,
		}
	},

	negabs: number => {
		requireArgs("negabs", [number], 1)
		const target = RandomBindingString()
		return {
			genBindings: [{ source: `((-1 + (${number} < 0) * 2) * ${number})`, target }],
			value: target,
		}
	},

	new: expression => {
		requireArgs("new", [expression], 1)
		const target = RandomBindingString()
		return {
			genBindings: [{ source: expression, target }],
			value: target,
		}
	},

	sqrt: input => {
		requireArgs("sqrt", [input], 1)
		const ret = RandomBindingString()
		const isNegative = RandomBindingString()
		const isLowerThanTwo = RandomBindingString()
		const next = RandomBindingString()
		const nextEqualOrGreater = RandomBindingString()

		const converged = `((${nextEqualOrGreater} * ${ret}) + ((not ${nextEqualOrGreater}) * ${next}))`
		const nonNegative = `((${isLowerThanTwo} * ${input}) + ((not ${isLowerThanTwo}) * ${converged}))`

		return {
			genBindings: [
				{ source: `(${input} < 0)`, target: isNegative },
				{ source: `(${input} < 2)`, target: isLowerThanTwo },
				{ source: input, target: ret },
				{ source: `(${ret} + ${input} / ${ret}) / 2`, target: next },
				{ source: `(${next} = ${ret}) or (${next} > ${ret})`, target: nextEqualOrGreater },
				{ source: `(${isNegative} * -1) + ((not ${isNegative}) * ${nonNegative})`, target: ret },
			],
			value: ret,
		}
	},

	cache_value: (cache_binding, override_binding, is_read) => {
		requireArgs("cache_value", [cache_binding, override_binding, is_read], 3)
		return {
			value: `((${is_read} * ${cache_binding}) + ((not ${is_read}) * ${override_binding}))`,
		}
	},

	vector_length: (x, y, z) => {
		requireArgs("vector_length", [x, y, z], 3)
		const sumSq = defaultFunctions.new(`${y} * ${y} + ${x} * ${x} + ${z} * ${z}`)
		const root = defaultFunctions.sqrt(sumSq.value)

		return {
			genBindings: [...(sumSq.genBindings ?? []), ...(root.genBindings ?? [])],
			value: root.value,
		}
	},

	strlen: str => {
		if (!isHasBinding(str)) throw new Error("Invalid string")

		const count = RandomBindingString()
		const inputStr = RandomBindingString()

		return {
			genBindings: [
				{ source: `0 * (${str} = 'a')`, target: count },
				{ source: `'a' + ${str}`, target: inputStr },
				{
					source: `${count} + (not ((('%.' + (${count} + 1) + 's') * ${inputStr}) = ${inputStr}))`,
					target: count,
				},
			],
			value: count,
		}
	},

	not_contains: (source_str, contains_str) => {
		requireArgs("not_contains", [source_str, contains_str], 2)
		return {
			value: `(${source_str} - ${contains_str}) = ${source_str}`,
		}
	},

	contains: (source_str, contains_str) => {
		requireArgs("contains", [source_str, contains_str], 2)
		return {
			value: `not ((${source_str} - ${contains_str}) = ${source_str})`,
		}
	},

	starts_with: (source_str, start_str) => {
		requireArgs("starts_with", [source_str, start_str], 2)
		if (isString(source_str) && isString(start_str)) {
			return { value: `${source_str.slice(1, -1).startsWith(start_str.slice(1, -1))}` }
		}
		if (!isString(source_str) && isString(start_str)) {
			return { value: `('%.${start_str.length - 2}s' * ${source_str} = ${start_str})` }
		}

		const prefix = `'asajs:${RandomString(5)}:'`
		const genBindings: GenBinding[] = []

		let srcExpr: string
		if (isString(source_str)) {
			srcExpr = `${prefix.slice(0, -1)}${source_str.slice(1)}`
		} else {
			srcExpr = RandomBindingString()
			genBindings.push({ source: `${prefix} + ${source_str}`, target: srcExpr })
		}

		const startBind = RandomBindingString()
		genBindings.push({ source: `${prefix} + ${start_str}`, target: startBind })

		return {
			genBindings,
			value: `not ((${srcExpr} - ${startBind}) = ${srcExpr})`,
		}
	},

	str_slice: (str, start, end) => {
		const prefix = `'asajs:${RandomString(5)}:'`
		const prefixLen = prefix.length - 2

		let prefixedSource: string
		if (isBinding(str)) prefixedSource = `(${prefix} + ${str})`
		else if (isString(str)) prefixedSource = `${prefix.slice(0, -1)}${str.slice(1)}`
		else throw new Error("Invalid str")

		const baseBind: GenBinding = { source: prefixedSource, target: RandomBindingString() }
		const startFmt = formatSliceBound(start, prefixLen, "start")

		if (!end) {
			return {
				genBindings: [baseBind],
				value: `${baseBind.target} - (${startFmt} * ${baseBind.target})`,
			}
		}

		const endFmt = formatSliceBound(end, prefixLen, "end")
		const endBind: GenBinding = {
			source: `(${endFmt} * ${baseBind.target})`,
			target: RandomBindingString(),
		}

		return {
			genBindings: [baseBind, endBind],
			value: `${endBind.target} - (${startFmt} * ${endBind.target})`,
		}
	},

	bs: input_binding => {
		if (!isBinding(input_binding)) throw new Error("Invalid input binding")
		return { doNotAddParentesis: true, value: bs(input_binding as Binding) }
	},

	vs: input_variable => {
		if (!isVariable(input_variable)) throw new Error("Invalid input binding")
		return { doNotAddParentesis: true, value: vs(input_variable as Variable) }
	},

	translatable: key => {
		requireArgs("translatable", [key], 1)
		return {
			genBindings: [],
			value: `'%' + ${key}`,
		}
	},

	bind: (value, bait) => {
		requireArgs("bind", [value, bait], 2)
		const target = RandomBindingString()
		return {
			genBindings: [{ source: `((${bait} - ${bait}) + ${value})`, target }],
			value: target,
		}
	},

	int: (input, length) => {
		requireArgs("int", [input, length], 2)
		if (!isNumber(length) || !Number.isInteger(+length) || +length < 1 || +length > 9) {
			throw new Error("Function 'int' requires a digit count between 1 and 9")
		}

		const genBindings: GenBinding[] = []
		const absolute = defaultFunctions.abs(input)
		genBindings.push(...absolute.genBindings!)

		// Peel off one decimal digit per step, from the highest one down.
		let rest = absolute.value
		const digits: string[] = []
		for (let i = +length - 1; i >= 0; i--) {
			const unit = 10 ** i
			const steps = Array.from({ length: 9 }, (_, c) => `(${rest} >= ${(c + 1) * unit})`).join(" + ")
			const digit = RandomBindingString()
			genBindings.push({ source: `(${unit} * (${steps}))`, target: digit })
			digits.push(digit)

			if (i === 0) break
			const next = RandomBindingString()
			genBindings.push({ source: `(${rest} - ${digit})`, target: next })
			rest = next
		}

		const value = RandomBindingString()
		genBindings.push({ source: `((${digits.join(" + ")}) * (1 - (${input} < 0) * 2))`, target: value })
		return { genBindings, value }
	},
}

for (const [key, fn] of Object.entries(defaultFunctions)) {
	FunctionMap.set(key, fn)
}

if (bindingFunctions) {
	for (const [key, customFn] of Object.entries(bindingFunctions)) {
		FunctionMap.set(key, (...args: Expression[]) => {
			const { generate_bindings, return_value } = customFn(...args)
			if (!generate_bindings) return { value: return_value }

			const resolved = ResolveBinding(new Map(), ...(generate_bindings as BindingItem[]))
			return {
				genBindings: resolved.map(({ source_property_name, target_property_name }) => ({
					source: source_property_name!,
					target: target_property_name!,
				})),
				value: return_value,
			}
		})
	}
}
