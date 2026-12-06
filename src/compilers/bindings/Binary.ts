import { RandomBindingString } from "../../components/Utils.js"
import { Binding } from "../../types/properties/value.js"
import { GenBinding } from "./types.js"

export function intToBin(input: string) {
	const ret = RandomBindingString()
	const bindings: GenBinding[] = [
		{
			source: `(${input} < 0)`,
			target: `${ret}0`,
		},
	]

	return { ret, bindings }
}

export function binToInt(input: Binding) {
	const ret = RandomBindingString()
	const signBit = `${input}0` as Binding

	const bindings: GenBinding[] = [
		{
			source: `(-1 + ((${signBit} = 0) * 2))`,
			target: `${ret}0`,
		},
		{
			source: `(${Array.from({ length: 31 }, (_, i) => `${input}${i + 1}`).join(" + ")})`,
			target: ret,
		},
	]

	return { ret, bindings }
}
