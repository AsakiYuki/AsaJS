import { AnimationKeyframe } from "../components/AnimationKeyframe.js"
import { Class } from "../components/Class.js"
import { UI } from "../components/UI.js"
import { AnimType } from "../types/enums/AnimType.js"
import { Renderer } from "../types/enums/Renderer.js"
import { Type } from "../types/enums/Type.js"
import { isBuildMode } from "./Configuration.js"
import { isForbiddenKey } from "./SafePath.js"

type Element = UI<Type, Renderer | null> | AnimationKeyframe<AnimType>

interface FileEntry {
	namespace: string
	elements: Element[]
}

export const MemoryModify: Record<string, Record<string, unknown>> = Object.create(null)

export class Memory extends Class {
	protected static files = new Map<string, FileEntry>()

	public static add(element: Element) {
		if (!isBuildMode) return

		let file = Memory.files.get(element.path)
		if (!file) {
			file = { namespace: element.namespace, elements: [] }
			Memory.files.set(element.path, file)
		}

		if (file.namespace !== element.namespace) {
			console.error(`Namespace mismatch on ${element.name} (${element.namespace} !== ${file.namespace})`)
			process.exit(1)
		}

		file.elements.push(element)
	}

	public static build() {
		const data = new Map<string, Record<string, any>>()

		for (const [path, { elements, namespace }] of Memory.files) {
			const record: Record<string, any> = Object.create(null)
			record.namespace = namespace
			for (const element of elements) {
				if (element.name === "namespace" || isForbiddenKey(element.name)) continue
				record[element.name] = element
			}
			data.set(path, record)
		}

		return data
	}
}
