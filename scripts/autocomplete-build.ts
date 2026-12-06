import fs from "fs"

const data: Record<string, Record<string, any>> = JSON.parse(fs.readFileSync("cache/vanilla-defs.json", "utf-8"))

function toSafeTypeName(str: string, seen: Set<string>): string {
	const cleaned = str
		.replace(/[^a-zA-Z0-9_]+/g, "_")
		.replace(/(?:^|_)([a-zA-Z0-9])/g, (_, char: string) => char.toUpperCase())
	let base = `${cleaned || "Namespace"}Type`
	if (/^\d/.test(base)) base = `_${base}`

	let unique = base
	let idx = 1
	while (seen.has(unique)) unique = `${base}_${idx++}`
	seen.add(unique)
	return unique
}

const intelliSense: string[] = [
	'import { Type as T } from "../enums/Type.js"\n',
	"export type Namespace = keyof VanillaUI",
	"export type Element<N extends Namespace> = Extract<keyof VanillaUI[N], string>",
	"export type VanillaElementInfo<N extends Namespace, K extends Element<N>> = VanillaUI[N][K]",
	"export type VanillaType<N extends Namespace, K extends Element<N>> = VanillaElementInfo<N, K> extends {",
	"\ttype: infer R extends T",
	"}",
	"\t? R",
	"\t: T.PANEL",
	"export type VanillaElementChilds<N extends Namespace, K extends Element<N>> = VanillaElementInfo<N, K> extends {",
	"\tchildren: infer C extends string",
	"}",
	"\t? C",
	"\t: string",
	"\n",
	"export type VanillaUI = {",
]

const namespaceTypes: string[] = []
const pathEntries: string[] = ["export const paths = {"]
const usedTypeNames = new Set<string>()

for (const [namespace, elements] of Object.entries(data)) {
	if (namespace === "undefined" || namespace === "__proto__" || namespace === "constructor") continue
	const typeName = toSafeTypeName(namespace, usedTypeNames)

	const typeLines: string[] = [`export type ${typeName} = {`]
	const elemPathLines: string[] = [`    ${JSON.stringify(namespace)}: {`]

	for (const [ePath, { file, type, children }] of Object.entries(elements)) {
		const rawType = String(type || "UNKNOWN").toUpperCase()
		const safeEnumMember = /^[A-Z_][A-Z0-9_]*$/.test(rawType) ? rawType : "UNKNOWN"
		const childUnion = children?.map((v: string) => JSON.stringify(String(v))).join(" | ") || "string"

		typeLines.push(`    ${JSON.stringify(ePath)}: { type: T.${safeEnumMember}, children: ${childUnion} },`)
		elemPathLines.push(`        ${JSON.stringify(ePath)}: ${JSON.stringify(String(file))},`)
	}

	typeLines.push("}\n")
	elemPathLines.push("    },")

	pathEntries.push(elemPathLines.join("\n"))
	intelliSense.push(`    ${JSON.stringify(namespace)}: ${typeName},`)
	namespaceTypes.push(typeLines.join("\n"))
}

intelliSense.push("}")
pathEntries.push("}")

fs.writeFileSync("src/types/vanilla/intellisense.ts", `${intelliSense.join("\n")}\n\n${namespaceTypes.join("\n")}`)
fs.writeFileSync("src/types/vanilla/paths.ts", pathEntries.join("\n"))
