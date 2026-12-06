import fs from "fs/promises"
import { PFFS } from "./components"
import "./custom"

const schema = PFFS.readFileJSON("ui.schema.json").definitions
const enumPath = "src/types/enums/"
const bagBindings = new Set(schema["hc:bag_binding"].enum)
const indexExports: string[] = []

function formatEnumMemberName(enumName: string, rawValue: string): string | undefined {
	if (enumName === "ButtonId") {
		const parts = rawValue.match(/\w+/g)
		if (!parts) return undefined
		return (parts[0] === "button" ? parts.slice(1) : parts).join("_").toUpperCase()
	}

	let name = rawValue.match(/\w+$/g)?.join("_")?.toUpperCase()
	if (!name) return undefined
	if (/^\d/.test(name)) name = `_${name}`
	return name
}

for (const [key, data] of Object.entries<any>(schema)) {
	if (!data.enum) continue

	const rawKeyName = key.match(/\w+$/)?.[0]
	if (!rawKeyName) continue
	const enumName = rawKeyName.replace(/[^a-zA-Z0-9_]/g, "_").toCamelCase(true)
	indexExports.push(`export { ${enumName} } from "./${enumName}.js"`)

	let extendValues: string[] = []
	try {
		const rawExtends = await fs.readFile(`extends/${rawKeyName}.txt`, "utf-8")
		extendValues = rawExtends.split(/\r?\n/).filter(line => line && !bagBindings.has(line))
		console.log(`Extended ${key} with ${extendValues.length} values`)
	} catch {}

	const seenCounts = new Map<string, number>()
	const lines: string[] = [`export enum ${enumName} {`]

	for (const value of new Set<string>([...data.enum, ...extendValues])) {
		const baseName = formatEnumMemberName(enumName, value)
		if (!baseName) continue

		const count = seenCounts.get(baseName) || 0
		seenCounts.set(baseName, count + 1)
		lines.push(`    ${count ? `${baseName}_${count}` : baseName} = ${JSON.stringify(value)},`)
	}

	if (enumName === "Type") {
		lines.push(`    UNKNOWN = "unknown",`)
	}

	lines.push("}")
	await fs.writeFile(`${enumPath}${enumName}.ts`, lines.join("\n"))
	console.log(`Generated enum ${enumName} with ${data.enum.length} values`)
}

await fs.writeFile(`${enumPath}index.ts`, indexExports.join("\n"))
