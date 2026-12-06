import fs from "fs"
import path from "path"

const SAFE_NAME_RE = /^[\w.-]+$/
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"])

export function isForbiddenKey(key: string): boolean {
	return FORBIDDEN_KEYS.has(key)
}

export function assertSafeName(name: string, label = "name"): string {
	if (!name || name === "." || name === ".." || !SAFE_NAME_RE.test(name) || isForbiddenKey(name)) {
		throw new Error(`Invalid ${label}: '${name}'`)
	}
	return name
}

export function resolveContainedPath(baseDir: string, subPath: string): string {
	const resolvedBase = path.resolve(baseDir)
	const resolvedTarget = path.resolve(resolvedBase, subPath)
	const rel = path.relative(resolvedBase, resolvedTarget)

	if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
		throw new Error(`Path '${subPath}' escapes base directory '${baseDir}'`)
	}

	return resolvedTarget
}

export function isSafeRegularFile(baseDir: string, targetPath: string): boolean {
	try {
		const resolvedTarget = resolveContainedPath(baseDir, path.relative(path.resolve(baseDir), path.resolve(targetPath)))
		const stat = fs.lstatSync(resolvedTarget)
		if (stat.isSymbolicLink() || !stat.isFile()) return false

		const realBase = fs.realpathSync(baseDir)
		const realTarget = fs.realpathSync(resolvedTarget)
		const rel = path.relative(realBase, realTarget)
		return Boolean(rel) && !rel.startsWith("..") && !path.isAbsolute(rel)
	} catch {
		return false
	}
}
