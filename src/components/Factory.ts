import { Type } from "../types/enums/Type.js"
import { Variable } from "../types/properties/value.js"
import { Class } from "./Class.js"
import { UI } from "./UI.js"

export class FactoryManager extends Class {
	private maxChildrenSize?: number
	private factoryVariables?: Variable[]
	private controlIds = new Map<string, UI<Type>>()
	private control?: UI<Type>

	constructor(protected name: string) {
		super()
	}

	setControlId(name: string, element: UI<Type>) {
		if (this.control) throw new Error("Cannot set control id after setting control")
		this.controlIds.set(name, element)
		return this
	}

	setControlIds(...elements: { name: string; element: UI<Type> }[]) {
		for (const { name, element } of elements) {
			this.setControlId(name, element)
		}
		return this
	}

	setControl(element: UI<Type>) {
		if (this.controlIds.size) throw new Error("Cannot set control after setting control ids")
		this.control = element
		return this
	}

	setMaxChildrenSize(size: number) {
		this.maxChildrenSize = size
		return this
	}

	protected toJSON() {
		const obj: Record<string, any> = { name: this.name }

		if (this.maxChildrenSize) obj.max_children_size = this.maxChildrenSize
		if (this.factoryVariables) obj.variables = this.factoryVariables
		if (this.control) obj.control_name = this.control.toString().slice(1)
		if (this.controlIds.size) {
			obj.control_ids = Object.fromEntries(Array.from(this.controlIds, ([k, v]) => [k, `${k}${v}`]))
		}

		return obj
	}
}
