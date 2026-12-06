import util from "node:util"
import { AnimType } from "../types/enums/AnimType.js"
import { SmartAnimation } from "../types/enums/SmartAnimation.js"
import { AnimationProperties } from "../types/properties/element/Animation.js"
import { Control, Value } from "../types/properties/value.js"
import { Class } from "./Class.js"
import { KeyframeController } from "./KeyframeController.js"

type Anim<T extends AnimType> = AnimationProperties<T> | number
type AnimWithSmartAnimation<T extends AnimType> = [SmartAnimation | Anim<T>, ...Anim<T>[]]

interface MutableAnimProps {
	duration?: Value<number>
	from?: unknown
	to?: unknown
}

const STANDALONE_ANIM_TYPES: readonly AnimType[] = [
	AnimType.ASEPRITE_FLIP_BOOK,
	AnimType.FLIP_BOOK,
	AnimType.WAIT,
]

export class Animation<T extends AnimType> extends Class {
	protected keyframes: KeyframeController<AnimType>[] = []
	protected loop = false
	private smartAnimationMode: SmartAnimation = "none"

	constructor(
		readonly type: T,
		...keyframes: AnimWithSmartAnimation<T>
	) {
		super()

		if (STANDALONE_ANIM_TYPES.includes(type)) {
			throw new Error(`${type} is not needed for Animation constructor, please use AnimationKeyframe instead!`)
		}

		if (typeof keyframes[0] === "string") {
			this.smartAnimationMode = keyframes[0]
			this.addKeyframes(...(keyframes.slice(1) as Anim<T>[]))
		} else {
			this.addKeyframes(...(keyframes as Anim<T>[]))
		}
	}

	protected lastKey() {
		return this.keyframes[this.keyframes.length - 1]
	}

	protected firstKey() {
		return this.keyframes[0]
	}

	at(index: number) {
		const frame = this.keyframes[index]
		if (!frame) throw new Error(`No frame at index ${index}`)
		return frame
	}

	private transformKeyframe(keyframe: Anim<T>): { type: AnimType; properties: AnimationProperties<AnimType> } {
		if (typeof keyframe === "number") {
			return { type: AnimType.WAIT, properties: { duration: keyframe } }
		}
		return { type: this.type, properties: { ...keyframe } }
	}

	private appendKeyframe(type: AnimType, properties: AnimationProperties<AnimType>) {
		const controller = new KeyframeController(type, properties)
		this.lastKey()?.setNext(controller)
		this.keyframes.push(controller)
	}

	private addKeyframes(...keyframes: Anim<T>[]) {
		const mode = this.smartAnimationMode
		if (mode !== "none" && mode !== "frame" && mode !== "smooth" && mode !== "smooth_loop") {
			throw new Error(`Unknown smart animation mode: ${mode}`)
		}

		let lastDuration: Value<number> = 0
		let lastTo: unknown

		for (const raw of keyframes) {
			const { type, properties } = this.transformKeyframe(raw)
			const props = properties as MutableAnimProps

			if (mode !== "none") {
				if (props.duration !== undefined) lastDuration = props.duration || 0
				props.duration = lastDuration

				if (type !== AnimType.WAIT) {
					if (mode === "frame") {
						if (props.from === undefined) props.from = props.to
						else if (props.to === undefined) props.to = props.from
					} else {
						if (props.to === undefined) throw new Error("To property is required in smooth mode")
						if (props.to) {
							if (props.from === undefined) props.from = lastTo
							lastTo = props.to
						}
					}
				}
			}

			this.appendKeyframe(type, properties)
		}

		if (mode === "smooth_loop") {
			const firstProps = this.firstKey()?.properties as MutableAnimProps | undefined
			if (firstProps && firstProps.from === undefined && lastTo !== undefined) {
				firstProps.from = lastTo
			}
		}

		if (this.loop && this.keyframes.length) {
			this.lastKey().setNext(this.firstKey())
		}
	}

	setLoop(loop: boolean) {
		this.loop = loop
		const last = this.lastKey()
		if (last) {
			if (loop) last.setNext(this.firstKey())
			else last.clearNext()
		}
		return this
	}

	toString(): Control {
		return String(this.firstKey()) as Control
	}

	protected [util.inspect.custom](_: unknown, opts: util.InspectOptions) {
		const out = this.keyframes.map((v, i) =>
			`  \x1b[33m${i}\x1b[0m: \x1b[33mKeyframe\x1b[0m<\x1b[92m${v.type}\x1b[0m> \x1b[92m"${v}"\x1b[0m ${util.inspect(v.serialize(), opts)}`.replace(
				/\n/g,
				"\n  ",
			),
		)

		return `\x1b[33mAnimation\x1b[0m<\x1b[92m${this.type}\x1b[0m> \x1b[92m"${this}"\x1b[0m {\n${out.join("\n")}\n}\n`
	}
}
