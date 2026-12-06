import nodepath from "path"
import util from "node:util"
import { buildFolder, fileExt, isNotObfuscate, uiBuildFolder } from "../compilers/Configuration.js"
import { FormatProperties } from "../compilers/FormatProperties.js"
import { Memory } from "../compilers/Memory.js"
import { isForbiddenKey, resolveContainedPath } from "../compilers/SafePath.js"
import { AnimType } from "../types/enums/AnimType.js"
import { ArrayName } from "../types/enums/ArrayName.js"
import { Operation } from "../types/enums/Operation.js"
import { Renderer } from "../types/enums/Renderer.js"
import { Type } from "../types/enums/Type.js"
import { Properties } from "../types/properties/components.js"
import {
	BindingItem,
	ButtonMapping,
	Control,
	ModificationItem,
	VariableItem,
	Variables,
} from "../types/properties/value.js"
import { Animation } from "./Animation.js"
import { AnimationKeyframe } from "./AnimationKeyframe.js"
import { Class } from "./Class.js"
import { FactoryManager } from "./Factory.js"
import { defaultNamespace, RandomNamespace, RandomString, ResolveBinding } from "./Utils.js"

export interface ExtendUI {
	name: string
	namespace: string
	toString(): string
}

type ChildInput<C extends UI<Type, Renderer | null>> = {
	child: C
	properties?: C extends UI<infer T, infer K> ? Partial<Properties<T, K>> : never
	name?: string
	callback?: (name: string, parent: UI<Type, Renderer | null>) => void
}

export class UI<T extends Type, K extends Renderer | null = null> extends Class {
	readonly path: string
	readonly name: string
	readonly namespace: string
	readonly extendable: boolean

	extend?: UI<Type, Renderer | null> | ExtendUI

	protected readonly controls = new Map<string, [UI<Type, Renderer | null>, Properties<Type, Renderer | null>]>()
	protected readonly bindings: BindingItem[] = []
	protected readonly variables: VariableItem[] = []
	protected readonly buttonMappings: ButtonMapping[] = []
	protected readonly anims: (Animation<AnimType> | AnimationKeyframe<AnimType>)[] = []
	protected extendType?: Type
	protected factory?: FactoryManager

	protected properties: Properties<T, K> = {} as Properties<T, K>
	protected bindCache = new Map<string, unknown>()

	constructor(
		public type?: T,
		name?: string,
		namespace?: string,
		path?: string,
		allowObfuscate = true,
	) {
		super()

		if (name === "namespace" || (name && isForbiddenKey(name))) {
			throw new Error(`Invalid element name: '${name}'`)
		}

		if (isNotObfuscate || !allowObfuscate) {
			this.name = name || RandomString(16)
			this.namespace = namespace || defaultNamespace || RandomNamespace()
		} else {
			this.name = RandomString(16)
			this.namespace = RandomNamespace()
		}

		if (/[\\/]|\.\./.test(this.namespace) || isForbiddenKey(this.namespace)) {
			throw new Error(`Invalid namespace: '${this.namespace}'`)
		}

		this.path = path || nodepath.join(uiBuildFolder, `${this.namespace}${fileExt}`)
		resolveContainedPath(buildFolder, this.path)
		this.extendable = !this.name.includes("/")

		Memory.add(this)
	}

	setProperties(properties: Properties<T, K>) {
		this.properties = { ...this.properties, ...properties }
		return this
	}

	setFactory(factory: FactoryManager) {
		this.factory = factory
		return this
	}

	addBindings(...bindings: BindingItem[]) {
		this.bindings.push(...ResolveBinding(this.bindCache, ...bindings))
		return this
	}

	addVariables(variables: Variables) {
		for (const [requires, value] of Object.entries(variables)) {
			this.variables.push({ requires, ...value })
		}
		return this
	}

	addButtonMappings(...mappings: ButtonMapping[]) {
		this.buttonMappings.push(...mappings)
		return this
	}

	addChild<CT extends Type, CK extends Renderer | null>(
		child: UI<CT, CK>,
		properties?: Properties<CT, CK>,
		name?: string,
		callback?: (name: string, parent: UI<CT, CK>) => void,
	) {
		if ((this as unknown) === child) throw new Error("Cannot add a child to itself")
		const childName = name || RandomString(16)
		this.controls.set(childName, [child, properties || {}])
		callback?.(childName, this as unknown as UI<CT, CK>)
		return this
	}

	addChilds<UIs extends readonly UI<Type, Renderer | null>[]>(...childs: { [I in keyof UIs]: ChildInput<UIs[I]> }) {
		const childrenList = childs as unknown as ChildInput<UI<Type, Renderer | null>>[]
		for (const { child, properties, name, callback } of childrenList) {
			this.addChild(child, properties, name, callback)
		}
		return this
	}

	addAnimations(...anims: (Animation<AnimType> | AnimationKeyframe<AnimType>)[]) {
		this.anims.push(...anims)
		return this
	}

	createExtends(properties?: Properties<T, K>, name?: string, namespace?: string, allowObfuscate?: boolean) {
		if (!this.extendable) throw new Error("This element is not extendable")
		const ui = new UI<T, K>(undefined, name, namespace, undefined, allowObfuscate)
		if (properties) ui.setProperties(properties)
		ui.extend = this
		ui.extendType = this.type || this.extendType
		return ui
	}

	toString(): Control {
		return `@${this.namespace}.${this.name}`
	}

	protected toJsonUI() {
		const obj: Record<string, any> = FormatProperties(this.properties)

		if (this.type) obj.type = this.type
		if (this.bindings.length) obj.bindings = this.bindings
		if (this.variables.length) obj.variables = this.variables
		if (this.buttonMappings.length) obj.button_mappings = this.buttonMappings
		if (this.factory) obj.factory = this.factory
		if (this.anims.length) obj.anims = this.anims.map(String)

		if (this.controls.size) {
			obj.controls = Array.from(this.controls, ([key, [child, props]]) => ({
				[`${key}${child}`]: FormatProperties(props),
			}))
		}

		return obj
	}

	protected toJSON() {
		return this.toJsonUI()
	}

	protected [util.inspect.custom](_: unknown, opts: util.InspectOptions) {
		const label = this.type || (this.extend ? `${this.extendType || "unknown"}:${this.extend}` : "unknown")
		return `\x1b[33mUI\x1b[0m<\x1b[92m${label}\x1b[0m> \x1b[92m"${this}"\x1b[0m ${util.inspect(this.toJsonUI(), opts)}\n`
	}
}

export class ModifyUI<T extends Type = Type.PANEL, S extends string = string> extends UI<T, null> {
	private clearedArrays = new Set<ArrayName | "variables">()
	protected modifications: ModificationItem[] = []

	constructor(namespace: string, name: string, path: string) {
		super(undefined, name, namespace, path, false)
	}

	private buildChildValue<CT extends Type, CK extends Renderer | null>(
		child: UI<CT, CK>,
		properties?: Properties<CT, CK>,
		name = RandomString(16),
	) {
		if ((this as unknown) === child) throw new Error("Cannot add a child to itself")
		return { [`${name}${child}`]: FormatProperties(properties) }
	}

	clearArray(arrayName: ArrayName) {
		this.clearedArrays.add(arrayName)
		return this
	}

	clearVariables() {
		this.clearedArrays.add("variables")
		return this
	}

	addModifications(...modifications: ModificationItem[]) {
		this.modifications.push(...modifications)
		return this
	}

	insertBackChild<CT extends Type, CK extends Renderer | null>(
		child: UI<CT, CK>,
		properties?: Properties<CT, CK>,
		name?: string,
	) {
		return this.addModifications({
			array_name: ArrayName.CONTROLS,
			operation: Operation.INSERT_BACK,
			value: this.buildChildValue(child, properties, name),
		})
	}

	insertFrontChild<CT extends Type, CK extends Renderer | null>(
		child: UI<CT, CK>,
		properties?: Properties<CT, CK>,
		name?: string,
	) {
		return this.addModifications({
			array_name: ArrayName.CONTROLS,
			operation: Operation.INSERT_FRONT,
			value: [this.buildChildValue(child, properties, name)],
		})
	}

	insertAfterChild<CT extends Type, CK extends Renderer | null>(
		where: S,
		child: UI<CT, CK>,
		properties?: Properties<CT, CK>,
		name?: string,
	) {
		return this.addModifications({
			array_name: ArrayName.CONTROLS,
			operation: Operation.INSERT_AFTER,
			control_name: where,
			value: this.buildChildValue(child, properties, name),
		})
	}

	insertBeforeChild<CT extends Type, CK extends Renderer | null>(
		where: S,
		child: UI<CT, CK>,
		properties?: Properties<CT, CK>,
		name?: string,
	) {
		return this.addModifications({
			array_name: ArrayName.CONTROLS,
			operation: Operation.INSERT_BEFORE,
			control_name: where,
			value: this.buildChildValue(child, properties, name),
		})
	}

	insertChild<CT extends Type, CK extends Renderer | null>(
		child: UI<CT, CK>,
		properties?: Properties<CT, CK>,
		name?: string,
	) {
		return this.insertFrontChild(child, properties, name)
	}

	replaceChild<CT extends Type, CK extends Renderer | null>(
		where: S,
		child: UI<CT, CK>,
		properties?: Properties<CT, CK>,
		name?: string,
	) {
		return this.addModifications({
			array_name: ArrayName.CONTROLS,
			operation: Operation.REPLACE,
			control_name: where,
			value: this.buildChildValue(child, properties, name),
		})
	}

	removeChild(name: S) {
		return this.addModifications({
			array_name: ArrayName.CONTROLS,
			operation: Operation.REMOVE,
			control_name: name,
		})
	}

	insertBackBindings(...bindings: BindingItem[]) {
		return this.addModifications({
			array_name: ArrayName.BINDINGS,
			operation: Operation.INSERT_BACK,
			value: ResolveBinding(this.bindCache, ...bindings),
		})
	}

	insertFrontBindings(...bindings: BindingItem[]) {
		return this.addModifications({
			array_name: ArrayName.BINDINGS,
			operation: Operation.INSERT_FRONT,
			value: ResolveBinding(this.bindCache, ...bindings),
		})
	}

	insertBindings(...bindings: BindingItem[]) {
		return this.insertFrontBindings(...bindings)
	}

	removeBinding(binding: BindingItem) {
		return this.addModifications({
			array_name: ArrayName.BINDINGS,
			operation: Operation.REMOVE,
			where: binding,
		})
	}

	insertBackButtonMappings(...buttonMappings: ButtonMapping[]) {
		return this.addModifications({
			array_name: ArrayName.BUTTON_MAPPINGS,
			operation: Operation.INSERT_BACK,
			value: buttonMappings,
		})
	}

	insertFrontButtonMappings(...buttonMappings: ButtonMapping[]) {
		return this.addModifications({
			array_name: ArrayName.BUTTON_MAPPINGS,
			operation: Operation.INSERT_FRONT,
			value: buttonMappings,
		})
	}

	insertButtonMappings(...buttonMappings: ButtonMapping[]) {
		return this.insertFrontButtonMappings(...buttonMappings)
	}

	removeButtonMapping(buttonMapping: ButtonMapping) {
		return this.addModifications({
			array_name: ArrayName.BUTTON_MAPPINGS,
			operation: Operation.REMOVE,
			where: buttonMapping,
		})
	}

	protected toJsonUIModify() {
		const obj = this.toJsonUI()
		for (const key of this.clearedArrays) {
			obj[key] = []
		}
		if (this.modifications.length) {
			obj.modifications = this.modifications
		}
		return obj
	}

	protected toJSON() {
		return this.toJsonUIModify()
	}

	protected [util.inspect.custom](_: unknown, opts: util.InspectOptions) {
		return `\x1b[33mUI\x1b[0m<\x1b[92mmodify\x1b[0m> \x1b[92m"${this}"\x1b[0m ${util.inspect(this.toJsonUIModify(), opts)}\n`
	}
}
