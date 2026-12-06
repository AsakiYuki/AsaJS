import { parse } from "jsonc-parser"
import { Github, PFFS } from "./components"

const user = "mojang"
const project = "bedrock-samples"
const branch = process.argv.includes("--preview") ? "preview" : "main"
const CONCURRENCY = 16

async function fetchFile(filePath: string) {
	return parse(await Github.readFile(user, project, branch, filePath))
}

async function main() {
	console.log("Prefetching...")
	const schemaData = await Github.readFile("KalmeMarq", "Bugrock-JSON-UI-Schemas", "main", "ui.schema.json")
	await PFFS.writeFile("ui.schema.json", schemaData)
	console.log("ui.schema.json fetched!")

	const defsDoc = await fetchFile("resource_pack/ui/_ui_defs.json")
	const uiDefs: string[] = Array.isArray(defsDoc?.ui_defs)
		? defsDoc.ui_defs.filter((v: unknown): v is string => typeof v === "string")
		: []

	await PFFS.writeFile("ui_defs.json", JSON.stringify(uiDefs, null, 2))
	console.log("ui_defs.json fetched!")

	let fetched = 0
	let cursor = 0

	const worker = async () => {
		while (cursor < uiDefs.length) {
			const uiPath = uiDefs[cursor++]
			const data = await fetchFile(`resource_pack/${uiPath}`)
			await PFFS.writeFile(uiPath, JSON.stringify(data, null, 2))
			console.log(`[${++fetched}/${uiDefs.length}] ${uiPath}`)
		}
	}

	await Promise.all(Array.from({ length: Math.min(CONCURRENCY, uiDefs.length) }, () => worker()))
}

main()
