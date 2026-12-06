import fs from "fs"
import { parse, ParseError } from "jsonc-parser"
import { assertSafeName, isSafeRegularFile, resolveContainedPath } from "../compilers/SafePath.js"
import { uiFiles } from "./utils.js"

export function rebaseUIFiles(pack_folder: string) {
	assertSafeName(pack_folder, "pack folder")
	const targetDir = resolveContainedPath("custom", pack_folder)
	if (!fs.existsSync(targetDir)) return

	const files = new Set([...uiFiles(pack_folder), "ui/_ui_defs.json", "ui/_global_variables.json"])

	for (const relativePath of files) {
		let fullPath: string
		try {
			fullPath = resolveContainedPath(targetDir, relativePath)
		} catch {
			continue
		}

		if (!isSafeRegularFile(targetDir, fullPath)) continue

		try {
			const errors: ParseError[] = []
			const parsedData = parse(fs.readFileSync(fullPath, "utf-8"), errors)
			if (parsedData !== undefined && typeof parsedData === "object" && errors.length === 0) {
				fs.writeFileSync(fullPath, JSON.stringify(parsedData, null, 4), "utf-8")
			}
		} catch (error) {
			console.error(`Parser error: ${fullPath}`, error)
		}
	}
}
