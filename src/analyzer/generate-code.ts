import fs from "fs"
import path from "node:path"
import { config } from "../compilers/Configuration.js"
import { assertSafeName, isForbiddenKey, resolveContainedPath } from "../compilers/SafePath.js"
import { Type } from "../types/enums/Type.js"

interface ElementDef {
	file: string
	type: string
	extends?: {
		name: string
		namespace: string
	}
	children?: string[]
}

type NamespaceDefs = Record<string, ElementDef>

const RESERVED_IDENTIFIERS = new Set([
	"UI",
	"Namespace",
	"Element",
	"ElementInfos",
	"GetType",
	"GetChilds",
	"Modify",
	"Type",
	"MemoryModify",
	"ModifyUI",
	"paths",
])

const HEADER = `import { Type, MemoryModify, ModifyUI } from "asajs"

type Namespace = keyof UI
type Element<N extends Namespace> = Extract<keyof UI[N], string>
type ElementInfos<N extends Namespace, K extends Element<N>> = UI[N][K]
type GetType<N extends Namespace, K extends Element<N>> = ElementInfos<N, K> extends { type: infer R extends Type } ? R : Type.PANEL
type GetChilds<N extends Namespace, K extends Element<N>> = ElementInfos<N, K> extends { children: infer C extends string } ? C : string

export default function Modify<T extends Namespace, K extends Element<T>>(namespace: T, name: K) {
	const map = paths as Record<string, string | Record<string, string>>
	if (!Object.hasOwn(map, namespace)) throw new Error(\`Namespace '\${namespace}' does not exist\`)

	const entry = map[namespace]
	const filePath = typeof entry === "string" ? entry : Object.hasOwn(entry, name) ? entry[name] : undefined
	if (!filePath) throw new Error(\`Element '\${name}' does not exist in namespace '\${namespace}'\`)

	const cached = Object.hasOwn(MemoryModify, filePath) ? MemoryModify[filePath]?.[name] : undefined
	if (cached) return cached as ModifyUI<GetType<T, K>, GetChilds<T, K>>

	const modifyUI = new ModifyUI<GetType<T, K>, GetChilds<T, K>>(namespace, name, filePath)
	const bucket = Object.hasOwn(MemoryModify, filePath)
		? MemoryModify[filePath]
		: (MemoryModify[filePath] = Object.create(null))
	bucket[name] = modifyUI
	return modifyUI
}`

function toSafeTypeIdentifier(raw: string, usedNames: Set<string>): string {
	const cleaned = raw
		.replace(/[^A-Za-z0-9_]+/g, "_")
		.replace(/(?:^|_)([a-zA-Z0-9])/g, (_, ch: string) => ch.toUpperCase())

	let candidate = cleaned || "NamespaceType"
	if (/^\d/.test(candidate)) candidate = `_${candidate}`
	if (RESERVED_IDENTIFIERS.has(candidate)) candidate = `${candidate}Namespace`

	let unique = candidate
	let suffix = 1
	while (usedNames.has(unique)) {
		unique = `${candidate}_${suffix++}`
	}
	usedNames.add(unique)
	return unique
}

export function genCustomCode(pack_folder: string) {
	assertSafeName(pack_folder, "pack folder")
	const defsPath = resolveContainedPath("database", `${pack_folder}-defs.json`)
	const database: Record<string, NamespaceDefs> = JSON.parse(fs.readFileSync(defsPath, "utf-8"))

	const namespaceTypes: string[] = []
	const uiEntries: string[] = []
	const pathMap: Record<string, string | Record<string, string>> = Object.create(null)
	const usedTypeNames = new Set<string>()

	for (const [namespace, elements] of Object.entries(database)) {
		if (isForbiddenKey(namespace) || !elements || typeof elements !== "object") continue

		const typeName = toSafeTypeIdentifier(namespace, usedTypeNames)
		const filePaths: Record<string, string> = Object.create(null)
		const elementLines: string[] = []

		for (const [elementPath, elementData] of Object.entries(elements)) {
			if (isForbiddenKey(elementPath) || !elementData || typeof elementData.file !== "string") continue

			const { file, type, children } = elementData
			filePaths[elementPath] = file

			const upperType = String(type || "PANEL").toUpperCase()
			const enumKey = Object.hasOwn(Type, upperType) ? upperType : "PANEL"
			const childrenUnion = children?.length
				? children.map(child => JSON.stringify(String(child))).join(" | ")
				: "string"

			elementLines.push(
				`    ${JSON.stringify(elementPath)}: {\n        type: Type.${enumKey},\n        children: ${childrenUnion}\n    },`,
			)
		}

		const uniqueFiles = Array.from(new Set(Object.values(filePaths)))
		if (!uniqueFiles.length) continue

		pathMap[namespace] = uniqueFiles.length === 1 ? uniqueFiles[0] : filePaths
		namespaceTypes.push(`type ${typeName} = {\n${elementLines.join("\n")}\n}`)
		uiEntries.push(`    ${JSON.stringify(namespace)}: ${typeName},`)
	}

	const outDir = config.ui_analyzer?.generate_path || "database"
	fs.mkdirSync(outDir, { recursive: true })
	const outFile = resolveContainedPath(outDir, `${pack_folder}.ts`)

	const content = [
		HEADER,
		`const paths = ${JSON.stringify(pathMap, null, 4)}`,
		`type UI = {\n${uiEntries.join("\n")}\n}`,
		...namespaceTypes,
	].join("\n\n")

	fs.writeFileSync(outFile, content, "utf-8")
}
