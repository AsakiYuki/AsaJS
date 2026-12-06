export function isBlankChar(char?: string) {
	return Boolean(char) && /^\s$/.test(char!)
}

export function isWordChar(char?: string) {
	return Boolean(char) && /^\w$/.test(char!)
}

export function isNumberChar(char?: string) {
	return Boolean(char) && /^\d$/.test(char!)
}

export function isHexChar(char?: string) {
	return Boolean(char) && /^[0-9a-fA-F]$/.test(char!)
}

export function isBinaryChar(char?: string) {
	return char === "0" || char === "1"
}

export function isOctalChar(char?: string) {
	return Boolean(char) && /^[0-7]$/.test(char!)
}

export function isCompileBinding(input: string) {
	return input.startsWith("[") && input.endsWith("]")
}

export function isHasBinding(input: string) {
	return /#\w+/.test(input)
}

export function isBinding(input: string) {
	return /^#\w+$/.test(input)
}

export function isVariable(input: string) {
	return /^\$\w+$/.test(input)
}

export function isNumber(input: string) {
	return /^[+-]?(?:\d+|\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(input)
}

export function isString(input: string) {
	return /^'.+'$/.test(input)
}
