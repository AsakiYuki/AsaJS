import * as Checker from "./Checker.js"
import { makeToken, Token, TokenKind, TSToken, TSTokenKind } from "./types.js"

const RADIX_CHECKERS: Record<string, (char?: string) => boolean> = {
	x: Checker.isHexChar,
	b: Checker.isBinaryChar,
	o: Checker.isOctalChar,
}

function lexError(input: string, offset: number, message = "Invalid character."): never {
	console.error(`\x1b[31merror: ${input}\n${" ".repeat(Math.max(0, offset))}^\n${message}\x1b[0m`)
	throw new Error(message)
}

export function Lexer(input: string, start = 0, end?: number) {
	const tokens: Token[] = []
	if (input.length === 0) return tokens

	const length = end ?? input.length
	let index = start

	do {
		if (index >= length) break
		const char = input[index]
		if (Checker.isBlankChar(char)) continue

		switch (char) {
			case "#":
			case "$": {
				const varStart = index
				if (index + 1 >= length || !Checker.isWordChar(input[index + 1])) lexError(input, index + 7)
				while (index + 1 < length && Checker.isWordChar(input[index + 1])) index++
				tokens.push(makeToken(input, TokenKind.VARIABLE, varStart, index - varStart + 1))
				break
			}

			case ",":
				tokens.push(makeToken(input, TokenKind.COMMA, index))
				break

			case "+":
			case "-":
			case "*":
			case "/":
			case "%":
			case "^":
			case "?":
			case ":":
				tokens.push(makeToken(input, TokenKind.OPERATOR, index))
				break

			case "(":
				tokens.push(makeToken(input, TokenKind.OPEN_PARENTHESIS, index))
				break

			case ")":
				tokens.push(makeToken(input, TokenKind.CLOSE_PARENTHESIS, index))
				break

			case "&":
			case "|":
			case "=":
				if (index + 1 < length && input[index + 1] === char) {
					tokens.push(makeToken(input, TokenKind.OPERATOR, index++, 2))
				} else {
					tokens.push(makeToken(input, TokenKind.OPERATOR, index))
				}
				break

			case "!":
			case ">":
			case "<":
				if (index + 1 < length && input[index + 1] === "=") {
					tokens.push(makeToken(input, TokenKind.OPERATOR, index++, 2))
				} else if (char !== "!" && index + 1 < length && input[index + 1] === char) {
					if (index + 2 < length && input[index + 2] === char) {
						tokens.push(makeToken(input, TokenKind.OPERATOR, index, 3))
						index += 2
					} else {
						tokens.push(makeToken(input, TokenKind.OPERATOR, index, 2))
						index += 1
					}
				} else {
					tokens.push(makeToken(input, TokenKind.OPERATOR, index))
				}
				break

			case "'": {
				const strStart = index++
				while (index < length && input[index] !== "'") index++
				if (index >= length) lexError(input, strStart + 7, "Unterminated string literal.")
				tokens.push(makeToken(input, TokenKind.STRING, strStart, index - strStart + 1))
				break
			}

			case "f": {
				if (index + 1 < length && input[index + 1] === "'") {
					const tsTokens: TSToken[] = []
					const tmplStart = index
					index += 2

					const pushStringSlice = (segStart: number, segEnd: number) => {
						if (segStart === segEnd) return
						tsTokens.push({
							kind: TSTokenKind.STRING,
							tokens: {
								kind: TokenKind.STRING,
								start: segStart,
								length: segEnd - segStart + 1,
								value: `'${input.slice(segStart, segEnd)}'`,
							},
						})
					}

					const skipSingleQuoted = (openPos: number) => {
						while (index < length && input[index] !== "'") index++
						if (index >= length) lexError(input, openPos + 7, "Unterminated string literal.")
					}

					const skipTemplateString = (openPos: number) => {
						while (index < length) {
							const c = input[index]
							if (c === "'") return
							if (c === "#" && index + 1 < length && input[index + 1] === "{") {
								const exprOpen = index
								index += 2
								skipExpression(exprOpen)
							}
							index++
						}
						lexError(input, openPos + 7, "Unterminated template string.")
					}

					const skipExpression = (openPos: number) => {
						let braceDepth = 1
						while (index < length) {
							const c = input[index]
							if (c === "'") {
								const qPos = index++
								skipSingleQuoted(qPos)
							} else if (c === "f" && index + 1 < length && input[index + 1] === "'") {
								const tmplPos = index
								index += 2
								skipTemplateString(tmplPos)
							} else if (c === "{") {
								braceDepth++
							} else if (c === "}") {
								if (--braceDepth === 0) return
							}
							index++
						}
						lexError(input, openPos + 7, "Unterminated template expression.")
					}

					let segStart = index
					let closed = false

					while (index < length) {
						const c = input[index]
						if (c === "#" && index + 1 < length && input[index + 1] === "{") {
							pushStringSlice(segStart, index)
							const exprOpen = index
							index += 2
							const exprStart = index
							skipExpression(exprOpen)
							tsTokens.push({
								kind: TSTokenKind.EXPRESSION,
								tokens: Lexer(input, exprStart, index),
							})
							segStart = ++index
						} else if (c === "'") {
							pushStringSlice(segStart, index)
							closed = true
							break
						} else {
							index++
						}
					}

					if (!closed) lexError(input, tmplStart + 7, "Unterminated template string.")

					if (tsTokens.length) {
						tokens.push(makeToken(tsTokens, TokenKind.TEMPLATE_STRING, tmplStart, index - tmplStart + 1))
					} else {
						tokens.push(makeToken(input, TokenKind.STRING, tmplStart + 1, index - tmplStart))
					}
					break
				}
			}
			// fallthrough when 'f' is not followed by "'"
			default: {
				const tokenStart = index

				if (Checker.isNumberChar(char)) {
					if (char === "0" && index + 1 < length) {
						const radixChecker = RADIX_CHECKERS[input[index + 1]]
						if (radixChecker) {
							index += 2
							if (index >= length || !radixChecker(input[index])) lexError(input, index + 6)
							while (index + 1 < length && radixChecker(input[index + 1])) index++
							tokens.push(makeToken(input, TokenKind.INT, tokenStart, index - tokenStart + 1))
							break
						}
					}

					while (index + 1 < length && Checker.isNumberChar(input[index + 1])) index++
					if (index + 1 < length && input[index + 1] === "e") {
						index++
						if (index + 1 < length && input[index + 1] === "-") index++
						if (index + 1 >= length || !Checker.isNumberChar(input[index + 1])) lexError(input, index + 7)
						while (index + 1 < length && Checker.isNumberChar(input[index + 1])) index++
					}

					tokens.push(makeToken(input, TokenKind.INT, tokenStart, index - tokenStart + 1))
				} else if (Checker.isWordChar(char)) {
					while (index + 1 < length && Checker.isWordChar(input[index + 1])) index++
					tokens.push(makeToken(input, TokenKind.WORD, tokenStart, index - tokenStart + 1))
				} else {
					lexError(input, index + 7)
				}
			}
		}
	} while (++index < length)

	return tokens
}
