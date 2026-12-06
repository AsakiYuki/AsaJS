import { config } from "../Configuration.js"
import { getUUID } from "./linker.js"

export const version: [number, number, number] = config.packinfo?.version || [4, 0, 1]

export async function genManifest() {
	const [headerUuid, moduleUuid] = await getUUID()
	return JSON.stringify({
		format_version: 2,
		header: {
			name: config.packinfo?.name || "AsaJS",
			description:
				config.packinfo?.description || "Create your Minecraft JSON-UI resource packs using JavaScript.",
			uuid: headerUuid,
			version,
			min_engine_version: [1, 21, 80],
		},
		modules: [
			{
				description: "This resource pack generate by AsaJS.",
				type: "resources",
				uuid: moduleUuid,
				version,
			},
		],
		subpacks: config.packinfo?.subpacks,
		metadata: config.packinfo?.metadata,
	})
}
