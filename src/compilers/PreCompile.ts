declare global {
	interface Map<K, V> {
		toJSON(): Record<string, V>
	}

	interface Array<T> {
		lastItem(): T
	}
}

Object.defineProperty(Map.prototype, "toJSON", {
	value: function () {
		return Object.fromEntries(this)
	},
	enumerable: false,
	configurable: true,
	writable: true,
})

Object.defineProperty(Array.prototype, "lastItem", {
	value: function () {
		return this[this.length - 1]
	},
	enumerable: false,
	configurable: true,
	writable: true,
})

const startTime = performance.now()
type LogType = "INFO" | "WARN"

const LOG_COLORS: Record<LogType, string> = {
	INFO: "\x1b[32mINFO\x1b[0m",
	WARN: "\x1b[33mWARN\x1b[0m",
}

export function sanitizeTerminalText(text: string): string {
	return text
		.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, "")
		.replace(/\x1b\[[0-9;?]*[A-LN-Za-z]/g, "")
		.replace(/[\x00-\x08\x0b-\x1a\x1c-\x1f\x7f]/g, "")
}

export function Log(type: LogType, message: string) {
	const elapsed = (performance.now() - startTime).toFixed(2)
	console.log(`\x1b[90m[${elapsed}ms]\x1b[0m`, `[${LOG_COLORS[type]}]`, sanitizeTerminalText(message), "\x1b[0m")
}
