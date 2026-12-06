import fs from "fs"
import fsp from "fs/promises"
import path from "path"
import JSONC from "jsonc-parser"

const CACHE_ROOT = path.resolve("cache")
fs.mkdirSync(CACHE_ROOT, { recursive: true })

function resolveCachePath(file: string): string {
	const resolved = path.resolve(CACHE_ROOT, file)
	const rel = path.relative(CACHE_ROOT, resolved)
	if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
		throw new Error(`Cache path escapes cache directory: '${file}'`)
	}
	return resolved
}

export const Github = {
	readFile: async (user: string, repo: string, branch: string, filePath: string) => {
		try {
			const res = await fetch(`https://raw.githubusercontent.com/${user}/${repo}/refs/heads/${branch}/${filePath}`)
			if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${filePath}`)
			return await res.text()
		} catch (error) {
			console.error(error)
			process.exit(1)
		}
	},
}

export const PFFS = {
	readFile: (file: string) => {
		try {
			return fs.readFileSync(resolveCachePath(file), "utf-8")
		} catch (error) {
			console.error(error)
			process.exit(1)
		}
	},

	writeFile: async (file: string, data: string) => {
		try {
			const fullPath = resolveCachePath(file)
			await fsp.mkdir(path.dirname(fullPath), { recursive: true })
			await fsp.writeFile(fullPath, data, "utf-8")
		} catch (error) {
			console.error(error)
			process.exit(1)
		}
	},

	readFileJSON: (file: string) => {
		try {
			return JSONC.parse(PFFS.readFile(file))
		} catch (error) {
			console.error(error)
			process.exit(1)
		}
	},

	writeFileJSON: (file: string, data: object) => PFFS.writeFile(file, JSON.stringify(data)),
}
