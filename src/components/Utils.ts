import {
	allowRandomStringName,
	forceRandomStringLength,
	isNotObfuscate,
	namespaceCount,
} from "../compilers/Configuration.js"
import { isCompileBinding } from "../compilers/bindings/Checker.js"
import { Lexer } from "../compilers/bindings/Lexer.js"
import { Parser } from "../compilers/bindings/Parser.js"
import { Token, TokenKind, TSToken, TSTokenKind } from "../compilers/bindings/types.js"
import { MemoryModify } from "../compilers/Memory.js"
import { isForbiddenKey } from "../compilers/SafePath.js"
import { AnimType } from "../types/enums/AnimType.js"
import { BindingType } from "../types/enums/BindingType.js"
import { ItemAuxID } from "../types/enums/Items.js"
import { Renderer } from "../types/enums/Renderer.js"
import { SmartAnimation } from "../types/enums/SmartAnimation.js"
import { Type } from "../types/enums/Type.js"
import { ComponenetsProperties, Properties } from "../types/properties/components.js"
import { AnimationProperties, KeyframeAnimationProperties } from "../types/properties/element/Animation.js"
import { Array3, Binding, BindingItem, Variable } from "../types/properties/value.js"
import { Element, Namespace, VanillaElementChilds, VanillaType } from "../types/vanilla/intellisense.js"
import { paths } from "../types/vanilla/paths.js"
import { Animation } from "./Animation.js"
import { AnimationKeyframe } from "./AnimationKeyframe.js"
import { FactoryManager } from "./Factory.js"
import { ModifyUI, UI } from "./UI.js"

type CompileBinding = `[${string}]`

export function Color(hex: string | number): Array3<number> {
	if (typeof hex === "number") {
		return [((hex >> 16) & 0xff) / 0xff, ((hex >> 8) & 0xff) / 0xff, (hex & 0xff) / 0xff]
	}

	if (hex.startsWith("#") && (hex.length === 7 || hex.length === 4)) {
		const full = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex
		const num = parseInt(full.slice(1), 16)
		if (!Number.isNaN(num)) return Color(num)
	}

	console.error(`Invalid color: ${hex}`)
	process.exit(1)
}

export function ResolveBinding(cache: Map<string, unknown>, ...bindings: BindingItem[]) {
	const result: BindingItem[] = []

	for (const rawBinding of bindings) {
		const binding: BindingItem = { ...rawBinding }

		if (binding.source_property_name) {
			if (isCompileBinding(binding.source_property_name)) {
				const expr = binding.source_property_name.slice(1, -1)
				let customTokens: Token[] | undefined

				if (binding.source_control_name) {
					const controlName = binding.source_control_name
					const mapTokens = (token: Token): Token => {
						if (token.kind === TokenKind.VARIABLE) {
							const mapKey = `mapping:${controlName}:${token.value}`
							let mapped = cache.get(mapKey) as Binding | undefined

							if (!mapped) {
								mapped = RandomBindingString()
								cache.set(mapKey, mapped)
								result.push({
									source_property_name: token.value,
									source_control_name: controlName,
									target_property_name: mapped,
									binding_type: BindingType.VIEW,
								})
							}

							return { ...token, value: mapped }
						}

						if (token.kind === TokenKind.TEMPLATE_STRING) {
							return {
								...token,
								value: token.value.map((tsToken: TSToken): TSToken =>
									tsToken.kind === TSTokenKind.STRING
										? tsToken
										: { ...tsToken, tokens: tsToken.tokens.map(mapTokens) },
								),
							}
						}

						return token
					}

					customTokens = Lexer(expr).map(mapTokens)
					delete binding.source_control_name
				}

				const { gen, out } = new Parser(expr, cache, customTokens).out()
				if (gen) result.push(...gen)
				binding.source_property_name = out
			}

			binding.binding_type ||= BindingType.VIEW
			if (!binding.target_property_name) throw new Error("Binding must have a target property name")
		} else if (binding.binding_collection_name) {
			binding.binding_type ||=
				Object.keys(binding).length > 1 ? BindingType.COLLECTION : BindingType.COLLECTION_DETAILS
		}

		result.push(binding)
	}

	return result
}

export let defaultNamespace: string | null = null

export function SetDefaultNamespace(input: string) {
	if (!/^[\p{L}\p{N}_-]+$/u.test(input) || isForbiddenKey(input)) throw new Error("Invalid namespace")
	defaultNamespace = input
}

export function ClearDefaultNamespace() {
	defaultNamespace = null
}

export function GenRandomString(length: number, base = 32) {
	if (forceRandomStringLength) length = forceRandomStringLength
	const chars = "0123456789abcdefghijklmnopqrstuvwxyz".slice(0, base)
	const out = new Array<string>(length)

	try {
		const buffer = new Uint8Array(length)
		crypto.getRandomValues(buffer)
		for (let i = 0; i < length; i++) out[i] = chars[buffer[i] % base]
	} catch {
		for (let i = 0; i < length; i++) out[i] = chars[Math.floor(Math.random() * base)]
	}

	return out.join("")
}

const StringID = GenRandomString(5)
const namespacePool = Array.from({ length: namespaceCount }, (_, index) =>
	allowRandomStringName ? GenRandomString(16) : `${StringID}_namespace_${index + 1}`,
)

export function RandomNamespace() {
	return namespacePool[Math.floor(Math.random() * namespacePool.length)]
}

let rndStr = 1
export function RandomString(length: number, base = 32, force?: boolean) {
	return force || allowRandomStringName ? GenRandomString(length, base) : `${StringID}_string_${rndStr++}`
}

let rndStrBind = 1
export function RandomBindingString(length = 16, base = 32, force?: boolean): Binding {
	return force || allowRandomStringName ? `#${GenRandomString(length, base)}` : `#${StringID}_binding_${rndStrBind++}`
}

let rndVarBind = 1
export function RandomVariableString(length = 16, base = 32, force?: boolean): Variable {
	return force || allowRandomStringName
		? `$${GenRandomString(length, base)}`
		: `$${StringID}_variable_${rndVarBind++}`
}

const rndMap = new Map<string, string>()

function memoizeObfuscated<T extends string>(input: T, generator: () => T): T {
	if (isNotObfuscate) return input
	let cached = rndMap.get(input) as T | undefined
	if (!cached) {
		cached = generator()
		rndMap.set(input, cached)
	}
	return cached
}

export function s(input: string) {
	return memoizeObfuscated(input, () => RandomString(16))
}

export function bs(input: Binding): Binding {
	return memoizeObfuscated(input, () => RandomBindingString())
}

export function vs(input: Variable): Variable {
	const [name, mode] = input.split("|") as [Variable, string?]
	const suffix = mode ? `|${mode}` : ""
	return `${memoizeObfuscated(name, () => RandomVariableString())}${suffix}` as Variable
}

export function GetItemByAuxID(auxID: number) {
	const item = ItemAuxID[auxID]
	if (item) return `minecraft:${item.toLowerCase()}`
}

export function f(input: string): CompileBinding {
	if (/^'.+'$/.test(input)) input = `f${input}`
	else if (!/^f'.+'$/.test(input)) input = `f'${input}'`
	return b(input)
}

export function b(input: string): CompileBinding {
	return `[${input}]`
}

const vanillaPaths = paths as Record<string, string | Record<string, string>>

export function Modify<T extends Namespace, K extends Element<T>>(namespace: T, name: K) {
	if (!Object.hasOwn(vanillaPaths, namespace)) throw new Error(`Namespace '${namespace}' does not exist`)
	const entry = vanillaPaths[namespace]

	const filePath = typeof entry === "string" ? entry : Object.hasOwn(entry, name) ? entry[name] : undefined
	if (!filePath) throw new Error(`Element '${name}' does not exist in namespace '${namespace}'`)

	const cached = Object.hasOwn(MemoryModify, filePath) ? MemoryModify[filePath]?.[name] : undefined
	if (cached) return cached as ModifyUI<VanillaType<T, K>, VanillaElementChilds<T, K>>

	const modifyUI = new ModifyUI<VanillaType<T, K>, VanillaElementChilds<T, K>>(namespace, name, filePath)
	const bucket = Object.hasOwn(MemoryModify, filePath)
		? MemoryModify[filePath]
		: (MemoryModify[filePath] = Object.create(null))
	bucket[name] = modifyUI

	return modifyUI
}

export function Factory(name: string) {
	return new FactoryManager(name)
}

const createUI =
	<T extends keyof ComponenetsProperties>(type: T) =>
	(properties?: ComponenetsProperties[T], namespace?: string, name?: string, allowObfuscate?: boolean) =>
		new UI<T, null>(type, name, namespace, undefined, allowObfuscate).setProperties(
			(properties || {}) as Properties<T, null>,
		)

export const Panel = createUI(Type.PANEL)
export const CollectionPanel = createUI(Type.COLLECTION_PANEL)
export const StackPanel = createUI(Type.STACK_PANEL)
export const InputPanel = createUI(Type.INPUT_PANEL)
export const Grid = createUI(Type.GRID)
export const Screen = createUI(Type.SCREEN)
export const Image = createUI(Type.IMAGE)
export const Label = createUI(Type.LABEL)
export const TooltipTrigger = createUI(Type.TOOLTIP_TRIGGER)
export const Button = createUI(Type.BUTTON)
export const Toggle = createUI(Type.TOGGLE)
export const Dropdown = createUI(Type.DROPDOWN)
export const SelectionWheel = createUI(Type.SELECTION_WHEEL)
export const EditBox = createUI(Type.EDIT_BOX)
export const ScrollbarBox = createUI(Type.SCROLLBAR_BOX)
export const ScrollbarTrack = createUI(Type.SCROLL_TRACK)
export const ScrollView = createUI(Type.SCROLL_VIEW)
export const Slider = createUI(Type.SLIDER)
export const SliderBox = createUI(Type.SLIDER_BOX)

export function Custom<R extends Renderer>(
	renderer: R,
	properties?: Properties<Type.CUSTOM, R>,
	namespace?: string,
	name?: string,
	allowObfuscate?: boolean,
) {
	return new UI<Type.CUSTOM, R>(Type.CUSTOM, name, namespace, undefined, allowObfuscate).setProperties({
		renderer,
		...properties,
	} as Properties<Type.CUSTOM, R>)
}

export function ExtendsOf<T extends Type, K extends Renderer | null>(
	element: UI<T, K>,
	properties?: Properties<T, K>,
	namespace?: string,
	name?: string,
	allowObfuscate?: boolean,
) {
	return element.createExtends(properties, name, namespace, allowObfuscate) as typeof element
}

export function VanillaExtendsOf<T extends Namespace, K extends Exclude<Element<T>, `${string}/${string}`>>(
	originNamespace: T,
	originName: K,
	properties?: Properties<VanillaType<T, K>, null>,
	namespace?: string,
	name?: string,
) {
	const ui = new UI<VanillaType<T, K>, null>(undefined, name, namespace)
	if (properties) ui.setProperties(properties)
	ui.extend = {
		name: originName,
		namespace: originNamespace,
		toString: () => `@${originNamespace}.${originName}`,
	}
	return ui
}

const createKeyframe =
	<T extends AnimType>(type: T) =>
	(properties?: KeyframeAnimationProperties<T>, namespace?: string, name?: string) =>
		new AnimationKeyframe(type, properties || {}, name, namespace)

export const OffsetKeyframe = createKeyframe(AnimType.OFFSET)
export const SizeKeyframe = createKeyframe(AnimType.SIZE)
export const UVKeyframe = createKeyframe(AnimType.UV)
export const ClipKeyframe = createKeyframe(AnimType.CLIP)
export const ColorKeyframe = createKeyframe(AnimType.COLOR)
export const AlphaKeyframe = createKeyframe(AnimType.ALPHA)
export const WaitKeyframe = createKeyframe(AnimType.WAIT)
export const FlipBookKeyframe = createKeyframe(AnimType.FLIP_BOOK)
export const AsepriteFlipBookKeyframe = createKeyframe(AnimType.ASEPRITE_FLIP_BOOK)

export type AnimationByType<T extends AnimType> = AnimationProperties<T> | number
export type AnimWithSmartAnim<T extends AnimType> = [SmartAnimation | AnimationByType<T>, ...AnimationByType<T>[]]

const createAnimation =
	<T extends AnimType>(type: T) =>
	(...keyframes: AnimWithSmartAnim<T>) =>
		new Animation(type, ...keyframes)

export const OffsetAnimation = createAnimation(AnimType.OFFSET)
export const SizeAnimation = createAnimation(AnimType.SIZE)
export const UVAnimation = createAnimation(AnimType.UV)
export const ClipAnimation = createAnimation(AnimType.CLIP)
export const ColorAnimation = createAnimation(AnimType.COLOR)
export const AlphaAnimation = createAnimation(AnimType.ALPHA)

export function AnimationExtendsOf<T extends AnimType>(
	animation: AnimationKeyframe<T> | Animation<T>,
	properties?: AnimationProperties<T>,
) {
	const anim = new AnimationKeyframe(animation.type, properties || {})
	anim.extend = animation
	return anim
}
