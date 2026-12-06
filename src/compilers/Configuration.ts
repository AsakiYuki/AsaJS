import fs from "fs"
import path from "path"
import jsonc from "jsonc-parser"
import { createRequire } from "module"
import { Config } from "../../config.js"
import { rebaseUIFiles } from "../analyzer/rebaseUIFiles.js"
import { generateUIDefs } from "../analyzer/generate-ui-defs.js"
import { genCustomCode } from "../analyzer/generate-code.js"
import { assertSafeName, resolveContainedPath } from "./SafePath.js"

const cliFlags = new Set(process.argv.filter(arg => arg.startsWith("--")).map(arg => arg.slice(2)))

export let isTestMode = false
try {
	const { name } = jsonc.parse(fs.readFileSync(path.resolve("package.json"), "utf-8"))
	isTestMode = name === "asajs"
} catch {}

const TEST_RANDOM_BINDING_FN = `export function RandomBindingString(length, base = 32) {
	const chars = "0123456789abcdefghijklmnopqrstuvwxyz".slice(0, base)
	const out = new Array(length)
	try {
		const buffer = new Uint8Array(length)
		crypto.getRandomValues(buffer)
		for (let i = 0; i < length; i++) out[i] = chars[buffer[i] % base]
	} catch {
		for (let i = 0; i < length; i++) out[i] = chars[Math.floor(Math.random() * base)]
	}
	return \`#\${out.join("")}\`
}\n`

if (!fs.existsSync("asajs.config.js")) {
	const templatePath = isTestMode
		? "resources/example-config.js"
		: path.join(process.cwd(), "node_modules/asajs/resources/example-config.js")
	const template = fs.readFileSync(templatePath, "utf-8")
	const header = isTestMode ? TEST_RANDOM_BINDING_FN : 'import { RandomBindingString } from "asajs"\n'
	const body = isTestMode ? template.replace("asajs/", "./") : template

	fs.writeFileSync("asajs.config.js", `${header}\n${body}`)
}

export const config: Config = createRequire(import.meta.url)(path.resolve(process.cwd(), "asajs.config.js")).config
export const debugMode = cliFlags.has("debug")

export const isBuildMode = cliFlags.has("build") || (config.compiler?.enabled ?? false)
export const isLinkMode = cliFlags.has("link") || (config.compiler?.autoImport ?? false)
export const unLinked = cliFlags.has("unlink") || !(config.compiler?.autoImport ?? true)
export const buildFolder = config.compiler?.buildFolder || "build"
export const uiBuildFolder = config.compiler?.uiBuildFolder || "asajs"

const rawExt = config.compiler?.fileExtension
export const fileExt = rawExt ? (rawExt.startsWith(".") ? rawExt : `.${rawExt}`) : ".json"

export const isNotObfuscate = debugMode || !config.compiler?.obfuscateStringName
export const allowRandomStringName = !debugMode && (config.compiler?.allowRandomStringName ?? true)
export const namespaceCount = config.compiler?.namespaceCount ?? 15
export const forceRandomStringLength = config.compiler?.forceRandomStringLength

export const bindingFunctions = config.binding_functions
export const bindingFuntions = bindingFunctions

if (!fs.existsSync(".gitignore")) {
	fs.writeFileSync(".gitignore", "node_modules\ncustom", "utf-8")
}

if (config.ui_analyzer?.enabled) {
	const outDir = config.ui_analyzer.generate_path || "database"
	for (const pack of config.ui_analyzer.imports ?? []) {
		assertSafeName(pack, "ui_analyzer import")
		if (fs.existsSync(resolveContainedPath(outDir, `${pack}.ts`))) continue

		if (!fs.existsSync(resolveContainedPath("database", `${pack}-defs.json`))) {
			const packDir = resolveContainedPath("custom", pack)
			if (!fs.existsSync(resolveContainedPath(packDir, "ui/_ui_defs.json"))) {
				throw new Error(`${pack} ui_defs.json not found`)
			}
			rebaseUIFiles(pack)
			generateUIDefs(pack)
		}

		genCustomCode(pack)
	}
}
