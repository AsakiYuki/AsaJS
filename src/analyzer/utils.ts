import fs from "fs"
import path from "path"
import jsonc from "jsonc-parser"
import { assertSafeName, isSafeRegularFile, resolveContainedPath } from "../compilers/SafePath.js"
import { paths } from "../types/vanilla/paths.js"

export const vanilla_ui_defs = Object.values(paths as Record<string, string | Record<string, string>>).flatMap(entry =>
	typeof entry === "string" ? entry : Object.values(entry),
)

const uiFilesCache = new Map<string, Set<string>>()

export function readUIDefs(pack_folder: string): string[] {
	assertSafeName(pack_folder, "pack folder")
	const packDir = resolveContainedPath("custom", pack_folder)
	const defsFile = resolveContainedPath(packDir, "ui/_ui_defs.json")
	if (!isSafeRegularFile(packDir, defsFile)) return []

	const parsed = jsonc.parse(fs.readFileSync(defsFile, "utf-8"))
	if (!Array.isArray(parsed?.ui_defs)) return []

	return parsed.ui_defs.filter((entry: unknown): entry is string => {
		if (typeof entry !== "string") return false
		try {
			resolveContainedPath(packDir, entry)
			return true
		} catch {
			return false
		}
	})
}

export function uiFiles(pack_folder: string): Set<string> {
	assertSafeName(pack_folder, "pack folder")
	let cached = uiFilesCache.get(pack_folder)
	if (!cached) {
		cached = new Set([...readUIDefs(pack_folder), ...vanilla_ui_defs])
		uiFilesCache.set(pack_folder, cached)
	}
	return cached
}
