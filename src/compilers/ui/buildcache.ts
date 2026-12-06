import fs from "fs/promises"
import path from "path"
import { buildFolder } from "../Configuration.js"

const cacheFile = path.join(buildFolder, "cache.json")

function resolveDefault<T>(defaultValue: (() => T) | T): T {
	return typeof defaultValue === "function" ? (defaultValue as () => T)() : defaultValue
}

export class BuildCache {
	private static queue: Promise<void> = Promise.resolve()

	private static enqueue<T>(task: () => Promise<T>): Promise<T> {
		const next = this.queue.then(task, task)
		this.queue = next.then(
			() => {},
			() => {},
		)
		return next
	}

	private static async readAll(): Promise<Record<string, any>> {
		try {
			return JSON.parse(await fs.readFile(cacheFile, "utf-8"))
		} catch {
			return {}
		}
	}

	private static async writeAll(data: Record<string, any>) {
		await fs.writeFile(cacheFile, JSON.stringify(data), "utf-8")
	}

	static async get<T = unknown>(key: string): Promise<T | null> {
		return this.enqueue(async () => {
			const data = await this.readAll()
			return (data[key] as T) ?? null
		})
	}

	static async getWithDefault<T = unknown>(key: string, defaultValue: (() => T) | T): Promise<T> {
		const value = await this.get<T>(key)
		return value ?? resolveDefault(defaultValue)
	}

	static async getWithSetDefault<T>(key: string, defaultValue: (() => T) | T): Promise<T> {
		return this.enqueue(async () => {
			const data = await this.readAll()
			if (key in data) return data[key] as T

			const value = resolveDefault(defaultValue)
			data[key] = value
			await this.writeAll(data)
			return value
		})
	}

	static async set(key: string, value: unknown) {
		return this.enqueue(async () => {
			const data = await this.readAll()
			data[key] = value
			await this.writeAll(data)
		})
	}
}
