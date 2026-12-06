import fs from "fs/promises"
import path from "path"
import { API_events } from "../../components/API.js"
import { UI } from "../../components/UI.js"
import { Type } from "../../types/enums/Type.js"
import { Parser } from "../bindings/Parser.js"
import { buildFolder, config, isBuildMode, isLinkMode, isTestMode, unLinked } from "../Configuration.js"
import { Memory } from "../Memory.js"
import { Log, sanitizeTerminalText } from "../PreCompile.js"
import { resolveContainedPath } from "../SafePath.js"
import { BuildCache } from "./buildcache.js"
import { disableRSP, enableRSP } from "./installer.js"
import { createBuildFolder, gamePath, getBuildFolderName, linkToGame, unlink } from "./linker.js"
import { genManifest, version } from "./manifest.js"

async function ensurePackIcon() {
	const destIcon = path.join(buildFolder, "pack_icon.png")
	try {
		await fs.stat(destIcon)
	} catch {
		const srcIcon = isTestMode
			? "resources/pack_icon.png"
			: path.join(process.cwd(), "node_modules/asajs/resources/pack_icon.png")
		try {
			await fs.copyFile(srcIcon, destIcon)
			Log("INFO", `${destIcon.replace(/\\/g, "/")} copied!`)
		} catch {
			Log("WARN", `cannot copy ${destIcon.replace(/\\/g, "/")}!`)
		}
	}
}

async function buildUI() {
	const build = Memory.build()

	build.set("ui/_ui_defs.json", {
		ui_defs: Array.from(build.keys(), v => v.replace(/\\/g, "/")),
	})

	if (config.global_variables) {
		build.set("ui/_global_variables.json", config.global_variables)
	}

	const createdFiles = await Promise.all(
		Array.from(build.entries(), async ([file, value]) => {
			const outFile = resolveContainedPath(buildFolder, file)
			await fs.mkdir(path.dirname(outFile), { recursive: true })

			const serialized = Object.fromEntries(
				Object.entries(value).map(([key, entry]: [string, any]) => {
					const extend = (entry as UI<Type>)?.extend
					return [extend ? `${key}${extend}` : key, entry]
				}),
			)

			await fs.writeFile(outFile, JSON.stringify(serialized), "utf-8")
			Log("INFO", `${outFile.replace(/\\/g, "/")} with ${Object.keys(value).length} elements created!`)
			build.delete(file)
			return file
		}),
	)

	const trackedFiles = [...createdFiles, "manifest.json"]

	await Promise.all([
		fs
			.writeFile(path.join(buildFolder, "manifest.json"), await genManifest(), "utf-8")
			.then(() => Log("INFO", `${buildFolder}/manifest.json created!`)),
		fs
			.writeFile(path.join(buildFolder, ".gitignore"), trackedFiles.join("\n"), "utf-8")
			.then(() => Log("INFO", `${buildFolder}/.gitignore created!`)),
		BuildCache.set("build-files", trackedFiles).then(() => Log("INFO", "build-files set!")),
		BuildCache.set("version", version).then(() => Log("INFO", "version set!")),
		ensurePackIcon(),
	]).catch(error => console.error(error))

	return createdFiles.length
}

if (isBuildMode) {
	let isBuilding = false
	process.on("beforeExit", async () => {
		if (isBuilding) return
		isBuilding = true

		if (Parser.hasError) {
			console.error()
			return
		}

		await createBuildFolder()
		await buildUI()
		if (isLinkMode) await linkToGame()
		if (config.compiler?.autoEnable) await enableRSP()
		else await disableRSP()

		Log("INFO", "Build completed!")
		console.log("========================= PACK INFO =========================")
		console.log("Name:", `\x1b[32m${sanitizeTerminalText(config.packinfo?.name || "MyPack")}\x1b[0m`)
		console.log(
			"Description:",
			`\x1b[32m${sanitizeTerminalText(config.packinfo?.description || "Create your Minecraft JSON-UI resource packs using JavaScript.")}\x1b[0m`,
		)
		console.log("Version:", config.packinfo?.version || [4, 0, 0])
		console.log("UUID:", await BuildCache.get<[string, string]>("uuid"))
		if (gamePath) {
			console.log(
				"Install Path:",
				`\x1b[32m"${path.join(gamePath, "development_resource_packs", await getBuildFolderName())}"\x1b[0m`,
			)
		}
		console.log("=============================================================")

		for (const listener of API_events.onBuildFinish) {
			listener(config)
		}
	})
} else if (isLinkMode) {
	linkToGame()
} else if (unLinked) {
	unlink()
}
