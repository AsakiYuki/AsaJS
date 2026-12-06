import crypto from "node:crypto"
import fs from "fs/promises"
import path from "path"
import { RandomString } from "../../components/Utils.js"
import { buildFolder } from "../Configuration.js"
import { Log } from "../PreCompile.js"
import { resolveContainedPath } from "../SafePath.js"
import { BuildCache } from "./buildcache.js"
import { getGamedataPath, PathInfo, pathinfo } from "./installer.js"

const BUILD_KEY_RE = /^asajs-build-[a-z0-9_]+$/i

export async function clearBuild() {
	const files = (await BuildCache.get<string[]>("build-files")) || []
	let removed = 0

	await Promise.all(
		files.map(async file => {
			if (typeof file !== "string") return
			try {
				const target = resolveContainedPath(buildFolder, file)
				await fs.rm(target)
				removed++
			} catch {}
		}),
	)

	if (removed) {
		Log("INFO", `Build folder cleared (${removed} files removed)!`)
	}
}

export async function createBuildFolder() {
	await fs.stat(buildFolder).catch(async () => {
		await fs.mkdir(buildFolder, { recursive: true })
		Log("INFO", "Build folder created!")
	})
	await clearBuild()
}

export async function getBuildFolderName() {
	const key = await BuildCache.getWithSetDefault("build-key", () => `asajs-build-${RandomString(16)}`)
	if (typeof key === "string" && BUILD_KEY_RE.test(key)) return key

	const freshKey = `asajs-build-${RandomString(16)}`
	await BuildCache.set("build-key", freshKey)
	return freshKey
}

export let gamePath: string | null = null

export async function linkToGame() {
	const gamedataPath = getGamedataPath()
	await BuildCache.set("last-gamedata-path", pathinfo)

	if (!gamedataPath) {
		console.warn("No gamedata path found, cannot link!")
		return
	}

	const sourcePath = path.resolve(buildFolder)
	const devPacksDir = path.resolve(gamedataPath, "development_resource_packs")
	const targetPath = resolveContainedPath(devPacksDir, await getBuildFolderName())

	await fs.mkdir(devPacksDir, { recursive: true })
	await fs.stat(targetPath).catch(async () => {
		const dangling = await fs.lstat(targetPath).catch(() => null)
		if (dangling?.isSymbolicLink()) {
			await fs.unlink(targetPath).catch(() => {})
		}
		await fs.symlink(sourcePath, targetPath, "junction")
		Log("INFO", "Linked build folder to gamedata!")
	})

	gamePath = gamedataPath
}

export async function unlink() {
	const gamedataPath = await BuildCache.get<PathInfo>("last-gamedata-path")
	if (!gamedataPath?.gamepath || typeof gamedataPath.gamepath !== "string") return

	const devPacksDir = path.resolve(gamedataPath.gamepath, "development_resource_packs")
	const targetPath = resolveContainedPath(devPacksDir, await getBuildFolderName())

	try {
		const stat = await fs.lstat(targetPath)
		if (!stat.isSymbolicLink()) {
			Log("WARN", `Skipped unlinking non-symlink target: ${targetPath}`)
			return
		}
		await fs.unlink(targetPath)
		Log("INFO", "Unlinked build folder from gamedata!")
	} catch (error) {
		console.error(error)
	}
}

export async function getUUID(): Promise<[string, string]> {
	return BuildCache.getWithSetDefault("uuid", () => [crypto.randomUUID(), crypto.randomUUID()])
}
