import fs from "fs"
import fsp from "fs/promises"
import os from "os"
import path from "path"
import jsonc from "jsonc-parser"
import { config } from "../Configuration.js"
import { Log } from "../PreCompile.js"
import { BuildCache } from "./buildcache.js"
import { version } from "./manifest.js"

interface PackInfo {
	pack_id: string
	subpack?: string
	version: [number, number, number]
}

export interface PathInfo<Platform = NodeJS.Platform> {
	os: Platform
	isGdk: boolean
	gamepath: string | null
}

export const pathinfo: PathInfo = {
	os: os.platform(),
	isGdk: false,
	gamepath: null,
}

function getGlobalResourcePackFile(gamepath: string) {
	return path.join(gamepath, "minecraftpe/global_resource_packs.json")
}

async function readGlobalRspFile(filepath: string): Promise<PackInfo[] | null> {
	try {
		const parsed = jsonc.parse(await fsp.readFile(filepath, "utf-8"))
		return Array.isArray(parsed) ? (parsed as PackInfo[]) : null
	} catch {
		return null
	}
}

async function writeGlobalRspFile(filepath: string, data: PackInfo[]) {
	try {
		await fsp.writeFile(filepath, JSON.stringify(data, null, 2), "utf-8")
	} catch {
		return null
	}
}

export async function enable(uuid: string, packVersion: [number, number, number], filepath: string) {
	let globalRsp = await readGlobalRspFile(filepath)
	if (!globalRsp) {
		if (!fs.existsSync(path.dirname(filepath))) return null
		globalRsp = []
	}

	const existing = globalRsp.find(data => data.pack_id === uuid)
	if (!existing) {
		globalRsp.push({ pack_id: uuid, version: packVersion })
		await writeGlobalRspFile(filepath, globalRsp)
		return true
	}

	if (existing.version.join(".") !== packVersion.join(".")) {
		existing.version = packVersion
		await writeGlobalRspFile(filepath, globalRsp)
		return true
	}

	return false
}

export async function disable(uuid: string, filepath: string) {
	const globalRsp = await readGlobalRspFile(filepath)
	if (!globalRsp) return null

	const filtered = globalRsp.filter(data => data.pack_id !== uuid)
	if (filtered.length === globalRsp.length) return false

	await writeGlobalRspFile(filepath, filtered)
	return true
}

async function getRspTargets(filterConfiguredGdkUser: boolean): Promise<{ label?: string; file: string }[]> {
	if (!pathinfo.gamepath) return []

	if (!pathinfo.isGdk) {
		return [{ file: getGlobalResourcePackFile(pathinfo.gamepath) }]
	}

	const usersRoot = path.join(pathinfo.gamepath, "../../..")
	const configuredId = config.compiler?.gdkUserId
	let userIds: string[]

	if (filterConfiguredGdkUser && configuredId && /^\d+$/.test(configuredId)) {
		userIds = [configuredId]
	} else {
		const entries = await fsp.readdir(usersRoot)
		userIds = filterConfiguredGdkUser ? entries.filter(id => id !== "Shared") : entries
	}

	return userIds.map(id => ({
		label: id,
		file: getGlobalResourcePackFile(path.join(usersRoot, id, "games/com.mojang")),
	}))
}

export async function enableRSP() {
	const targets = await getRspTargets(true)
	if (!targets.length) return

	const uuid = await BuildCache.get<[string, string]>("uuid")
	if (!uuid) return

	await Promise.all(
		targets.map(async ({ label, file }) => {
			if (await enable(uuid[0], version, file)) {
				Log("INFO", `Resource Pack enabled automaticly${label ? ` for ${label}` : ""}`)
			}
		}),
	)
}

export async function disableRSP() {
	const targets = await getRspTargets(false)
	if (!targets.length) return

	const uuid = await BuildCache.get<[string, string]>("uuid")
	if (!uuid) return

	await Promise.all(
		targets.map(async ({ label, file }) => {
			if (await disable(uuid[0], file)) {
				Log("INFO", `Resource Pack disabled automaticly${label ? ` for ${label}` : ""}`)
			}
		}),
	)
}

function resolveGdkSharedPath(appDataRoaming: string): string | null {
	const edition = config.compiler?.importToPreview ? "Minecraft Bedrock Preview" : "Minecraft Bedrock"
	const gdkPath = path.join(appDataRoaming, edition, "Users/Shared/games/com.mojang")
	if (fs.existsSync(gdkPath)) {
		pathinfo.isGdk = true
		return gdkPath
	}
	return null
}

export function getGamedataPath() {
	switch (pathinfo.os) {
		case "win32": {
			if (/Windows (10|11)/.test(os.version())) {
				const gdkPath = resolveGdkSharedPath(process.env.APPDATA!)
				if (gdkPath) return (pathinfo.gamepath = gdkPath)

				const isPreview = config.compiler?.importToPreview
				const uwpPath = path.join(
					process.env.LOCALAPPDATA!,
					"Packages",
					isPreview
						? "Microsoft.MinecraftWindowsBeta_8wekyb3d8bbwe"
						: "Microsoft.MinecraftUWP_8wekyb3d8bbwe",
					"LocalState/games/com.mojang",
				)
				if (fs.existsSync(uwpPath)) {
					return (pathinfo.gamepath = uwpPath)
				}
			}
			break
		}

		case "linux": {
			const dataHome = process.env.XDG_DATA_HOME || path.join(process.env.HOME!, ".local/share")
			const bolAppData = path.join(
				dataHome,
				"bedrock-on-linux/compatdata/pfx/drive_c/users/steamuser/AppData/Roaming",
			)
			const bolGdkPath = resolveGdkSharedPath(bolAppData)
			if (bolGdkPath) return (pathinfo.gamepath = bolGdkPath)

			const mcpelauncherPaths = [
				path.join(dataHome, "mcpelauncher/games/com.mojang"),
				path.join(process.env.HOME!, ".var/app/io.mrarm.mcpelauncher/data/mcpelauncher/games/com.mojang"),
			]
			for (const candidate of mcpelauncherPaths) {
				if (fs.existsSync(candidate)) return (pathinfo.gamepath = candidate)
			}
			break
		}

		default:
			console.warn(`Your platform is not supported the install feature yet!\nYour OS version: ${os.version()}`)
	}
}
