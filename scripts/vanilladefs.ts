import fs from "fs"

interface VanillaElement {
	extend?: {
		name: string
		namespace: string
	}
	anim_type?: string
	children?: string[]
	type: string
	file: string
}

type ElementMap = Map<string, VanillaElement>
type NamespaceMap = Map<string, ElementMap>

const files: string[] = JSON.parse(fs.readFileSync("cache/ui_defs.json", "utf-8"))
const vanilla: NamespaceMap = new Map()

function parseExtend(rawExtend: string, defaultNamespace: string) {
	const [first, second] = rawExtend.split(".")
	return second ? { namespace: first, name: second } : { namespace: defaultNamespace, name: first }
}

function scanEntries(
	namespace: string,
	file: string,
	elements: ElementMap,
	entries: [string, any][],
	prefix = "",
): string[] {
	const children: string[] = []

	for (const [fullname, properties] of entries) {
		const [name, rawExtend] = fullname.split("@")
		if (prefix && name.startsWith("$")) continue

		children.push(name)

		const item: VanillaElement = {
			file,
			type: properties.type,
		}

		if (!prefix && properties.anim_type) {
			item.anim_type = properties.anim_type
		}

		if (rawExtend && (!prefix || !rawExtend.startsWith("$"))) {
			item.extend = parseExtend(rawExtend, namespace)
		}

		const fullPath = prefix ? `${prefix}/${name}` : name
		elements.set(fullPath, item)

		if (Array.isArray(properties.controls)) {
			const controlEntries = properties.controls.map((c: Record<string, any>) => Object.entries(c)[0]).filter(Boolean)
			const nestedChildren = scanEntries(namespace, file, elements, controlEntries, fullPath)
			if (nestedChildren.length) item.children = nestedChildren
		}
	}

	return children
}

for (const file of files) {
	const { namespace, ...data } = JSON.parse(fs.readFileSync(`cache/${file}`, "utf-8"))
	let elements = vanilla.get(namespace)
	if (!elements) {
		elements = new Map()
		vanilla.set(namespace, elements)
	}
	scanEntries(namespace, file, elements, Object.entries(data))
}

function getActualType(name: string, namespace: string, visited = new Set<string>()): string | null | undefined {
	const key = `${namespace}.${name}`
	if (visited.has(key)) return undefined
	visited.add(key)

	const elem = vanilla.get(namespace)?.get(name)
	if (!elem) return undefined
	if (elem.anim_type) return null
	if (elem.type) return elem.type
	if (elem.extend) return getActualType(elem.extend.name, elem.extend.namespace, visited)
}

const json: Record<string, Record<string, VanillaElement>> = {}

for (const [namespace, elements] of vanilla) {
	for (const [name, element] of elements) {
		if (element.anim_type) {
			elements.delete(name)
			continue
		}

		if (element.extend) {
			const resolved = getActualType(element.extend.name, element.extend.namespace)
			if (resolved) element.type = resolved
			else if (resolved === null) {
				elements.delete(name)
				continue
			}
		}

		element.type ||= "unknown"
		;(json[namespace] ||= {})[name] = element
	}
}

const TYPE_HEADER = `interface Element {
	file: string
	type: string
	children?: string[]
	extend?: {
		name: string
		namespace: string
	}
}

interface VanillaDefs {
	[key: string]: {
		[key: string]: Element
	}
}`

const serialized = JSON.stringify(json, null, 4)
fs.writeFileSync("cache/vanilla-defs.json", serialized)
fs.writeFileSync("src/analyzer/vanilladefs.ts", `${TYPE_HEADER}\n\nexport const vanilladefs: VanillaDefs = ${serialized}`)
