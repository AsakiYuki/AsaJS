import fs from "fs"
import path from "path"
import { assertSafeName, isForbiddenKey, isSafeRegularFile, resolveContainedPath } from "../compilers/SafePath.js"
import { paths } from "../types/vanilla/paths.js"
import { uiFiles } from "./utils.js"
import { vanilladefs } from "./vanilladefs.js"

type Namespace = string
type ElementPath = string

interface ScanElement {
	file: string
	type?: string
	extends?: {
		name: string
		namespace: string
	}
	children?: string[]
}

const fileToNamespace = new Map<string, Namespace>()
for (const [namespace, entry] of Object.entries(paths as Record<string, string | Record<string, string>>)) {
	if (typeof entry === "string") {
		fileToNamespace.set(entry, namespace)
	} else {
		for (const file of Object.values(entry)) {
			fileToNamespace.set(file, namespace)
		}
	}
}

function parseExtendRef(extendStr: string, defaultNamespace: string) {
	const [first, second] = extendStr.split(".")
	return second ? { namespace: first, name: second } : { namespace: defaultNamespace, name: first }
}

function getVanillaElementType(namespace: string, name: string): string | undefined {
	if (!Object.hasOwn(vanilladefs, namespace)) return undefined
	const nsDefs = vanilladefs[namespace]
	if (!nsDefs || !Object.hasOwn(nsDefs, name)) return undefined
	return nsDefs[name]?.type
}

export function generateUIDefs(pack_folder: string) {
	assertSafeName(pack_folder, "pack folder")
	const packDir = resolveContainedPath("custom", pack_folder)
	const uiMap = new Map<Namespace, Map<ElementPath, ScanElement>>()

	for (const file of uiFiles(pack_folder)) {
		try {
			const fullPath = resolveContainedPath(packDir, file)
			if (!isSafeRegularFile(packDir, fullPath)) continue

			const fileContent: Record<string, any> = JSON.parse(fs.readFileSync(fullPath, "utf-8"))
			delete fileContent.file_signature

			const rawNamespace = typeof fileContent.namespace === "string" ? fileContent.namespace : undefined
			const namespace = rawNamespace || fileToNamespace.get(file)
			delete fileContent.namespace
			if (!namespace || isForbiddenKey(namespace)) continue

			let elementMap = uiMap.get(namespace)
			if (!elementMap) {
				elementMap = new Map()
				uiMap.set(namespace, elementMap)
			}

			const scanElements = (entries: [string, any][], prefix = ""): string[] => {
				const childNames: string[] = []

				for (const [rawKey, properties] of entries) {
					if (!properties || typeof properties !== "object" || properties.anim_type) continue

					const [name, extendRef] = rawKey.split("@")
					if (!name || name.startsWith("$") || isForbiddenKey(name)) continue

					childNames.push(name)
					const elementPath = `${prefix}${name}`
					if (isForbiddenKey(elementPath)) continue

					const item: ScanElement = { file }

					if (Array.isArray(properties.controls)) {
						const controlEntries = (properties.controls as unknown[])
							.filter((ctrl: unknown): ctrl is Record<string, any> => Boolean(ctrl) && typeof ctrl === "object")
							.map(ctrl => Object.entries(ctrl)[0])
							.filter(Boolean)
						const children = scanElements(controlEntries, `${elementPath}/`)
						if (children.length) item.children = children
					}

					if (typeof properties.type === "string") item.type = properties.type
					if (extendRef && !extendRef.startsWith("$")) {
						item.extends = parseExtendRef(extendRef, namespace)
					}

					elementMap!.set(elementPath, item)
				}

				return childNames
			}

			scanElements(Object.entries(fileContent))
		} catch {}
	}

	const resolveType = (name: string, namespace: string, visited = new Set<string>()): string | undefined => {
		const visitKey = `${namespace}.${name}`
		if (visited.has(visitKey)) return undefined
		visited.add(visitKey)

		const element = uiMap.get(namespace)?.get(name)
		if (element) {
			if (element.type) return element.type
			if (element.extends) return resolveType(element.extends.name, element.extends.namespace, visited)
		}

		return getVanillaElementType(namespace, name)
	}

	const output: Record<string, Record<string, ScanElement>> = Object.create(null)

	for (const [namespace, elementsMap] of uiMap) {
		for (const [name, element] of elementsMap) {
			if (!element.type) {
				const resolved = element.extends
					? resolveType(element.extends.name, element.extends.namespace)
					: getVanillaElementType(namespace, name)

				if (resolved) element.type = resolved
				else elementsMap.delete(name)
			}
		}

		if (elementsMap.size) {
			const nsRecord: Record<string, ScanElement> = Object.create(null)
			for (const [k, v] of elementsMap) nsRecord[k] = v
			output[namespace] = nsRecord
		}
	}

	fs.mkdirSync("database", { recursive: true })
	const outDefsPath = resolveContainedPath("database", `${pack_folder}-defs.json`)
	fs.writeFileSync(outDefsPath, JSON.stringify(output, null, 4), "utf-8")
}
