import nodepath from "path"
import util from "node:util"
import { buildFolder, fileExt, isNotObfuscate, uiBuildFolder } from "../compilers/Configuration.js"
import { FormatAnimationProperties } from "../compilers/FormatProperties.js"
import { Memory } from "../compilers/Memory.js"
import { isForbiddenKey, resolveContainedPath } from "../compilers/SafePath.js"
import { AnimType } from "../types/enums/AnimType.js"
import { KeyframeAnimationProperties } from "../types/properties/element/Animation.js"
import { Control } from "../types/properties/value.js"
import { Animation } from "./Animation.js"
import { Class } from "./Class.js"
import { defaultNamespace, RandomNamespace, RandomString } from "./Utils.js"

export class AnimationKeyframe<T extends AnimType> extends Class {
	readonly path: string
	readonly name: string
	readonly namespace: string

	extend?: AnimationKeyframe<T> | Animation<T>

	constructor(
		readonly type: T,
		readonly properties: KeyframeAnimationProperties<T>,
		name?: string,
		namespace?: string,
		path?: string,
		allowObfuscate = true,
	) {
		super()

		if (name === "namespace" || (name && isForbiddenKey(name))) {
			console.error(`Invalid keyframe name: '${name}'`)
			process.exit(1)
		}

		if (isNotObfuscate || !allowObfuscate) {
			this.name = name?.match(/^(\w|\/)+/)?.[0] || RandomString(16)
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

		Memory.add(this)
	}

	setNext(keyframe: AnimationKeyframe<AnimType>) {
		this.properties.next = keyframe
		return this
	}

	clearNext() {
		delete this.properties.next
		return this
	}

	protected toJsonUI() {
		return FormatAnimationProperties(this.properties)
	}

	protected toJSON() {
		if (this.extend) return this.toJsonUI()
		return {
			anim_type: this.type,
			...this.toJsonUI(),
		}
	}

	toString(): Control {
		return `@${this.namespace}.${this.name}`
	}

	protected [util.inspect.custom](_: unknown, opts: util.InspectOptions) {
		return `\x1b[33mAnimationKeyFrame\x1b[0m<\x1b[92m${this.type}\x1b[0m> \x1b[92m"${this}"\x1b[0m ${util.inspect(this.toJsonUI(), opts)}\n`
	}
}
