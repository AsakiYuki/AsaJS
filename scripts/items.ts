import fs from "fs"

const version = process.argv.includes("--preview") ? "preview" : "stable"

interface Item {
	id: number
	id_aux: number
	name: string
}

interface ItemAPI {
	version: string
	length: number
	items: Item[]
}

function toSafeEnumKey(rawName: string): string | null {
	let key = rawName.replace(/[^a-zA-Z0-9_]+/g, "_").toUpperCase()
	if (!key) return null
	if (/^\d/.test(key)) key = `_${key}`
	return key
}

async function main() {
	const res = await fetch(`https://www.asakiyuki.com/api/minecraft/items/id?version=${version}`)
	if (!res.ok) throw new Error(`HTTP ${res.status} fetching items`)

	const payload = (await res.json()) as ItemAPI
	if (!Array.isArray(payload?.items)) throw new Error("Invalid items response payload")

	const itemLines: string[] = ["export enum ItemAuxID {"]
	const seen = new Map<string, number>()

	for (const { name: fullname, id_aux } of payload.items) {
		if (typeof fullname !== "string" || !Number.isSafeInteger(id_aux)) continue
		const [, rawItemName = fullname] = fullname.split(":")
		const baseKey = toSafeEnumKey(rawItemName)
		if (!baseKey) continue

		const count = seen.get(baseKey) || 0
		seen.set(baseKey, count + 1)
		itemLines.push(`    ${count ? `${baseKey}_${count}` : baseKey} = ${id_aux},`)
	}

	itemLines.push("}")
	fs.writeFileSync("src/types/enums/Items.ts", itemLines.join("\n"))
}

main()
