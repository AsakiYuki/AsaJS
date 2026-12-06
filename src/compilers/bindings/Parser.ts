import { RandomBindingString } from "../../components/Utils.js"
import { BindingType } from "../../types/enums/BindingType.js"
import { BindingItem } from "../../types/properties/value.js"
import { isHasBinding } from "./Checker.js"
import { FunctionMap } from "./Function.js"
import { Lexer } from "./Lexer.js"
import { Expression, GenBinding, Token, TokenKind, TSToken, TSTokenKind } from "./types.js"

const COMPARISON_OPS = new Set(["==", ">", "<", ">=", "<=", "!="])
const ADDITIVE_OPS = new Set(["+", "-"])
const MULTIPLICATIVE_OPS = new Set(["*", "/", "%"])
const MAX_PARSE_DEPTH = 128

export class Parser {
	position = 0
	genBindings: GenBinding[] = []
	output: Expression
	tokens: Token[]
	private depth = 0

	static hasError = false

	constructor(
		private input: string,
		private cache = new Map<string, unknown>(),
		tokens?: Token[],
	) {
		this.tokens = tokens ?? Lexer(input)
		this.output = this.parseExpression()

		if (this.at()) {
			this.expect(TokenKind.EOF, "Unexpected token!")
		}
	}

	static intToBin(input: string) {
		const bindings: GenBinding[] = []
		const ret = RandomBindingString()

		for (let i = 0; i < 30; i++) {
			bindings.push({
				source: `(${input} / ${2 ** i} - (${input} / ${2 ** (i + 1)}) * 2)`,
				target: `${ret}${i}`,
			})
		}

		return { ret, bindings }
	}

	intToBin(input: string) {
		const cacheKey = `expr:${input}`
		if (this.cache.has(cacheKey)) return this.cache.get(cacheKey) as string

		const { ret, bindings } = Parser.intToBin(input)
		this.cache.set(cacheKey, ret)
		this.genBindings.push(...bindings)
		return ret
	}

	at() {
		return this.tokens[this.position]
	}

	eat() {
		return this.tokens[this.position++]
	}

	last() {
		return this.tokens[this.tokens.length - 1]
	}

	private isOperator(value?: string): boolean {
		const cur = this.at()
		return cur?.kind === TokenKind.OPERATOR && (value === undefined || cur.value === value)
	}

	private bindTernaryOperand(expr: Expression, source = expr): string {
		if (!isHasBinding(expr)) this.expect(TokenKind.WORD, "Unexpected token!")
		const target = RandomBindingString()
		this.genBindings.push({ source, target })
		return target
	}

	private parseExpression(): Expression {
		if (++this.depth > MAX_PARSE_DEPTH) {
			Parser.hasError = true
			throw new Error("Maximum binding expression nesting depth exceeded")
		}
		try {
			return this.parseTernaryExpression()
		} finally {
			this.depth--
		}
	}

	private parseTernaryExpression(): Expression {
		const left = this.parseOrExpression()

		if (this.isOperator("?")) {
			this.eat()
			const middle = this.parseExpression()

			if (!this.isOperator(":")) this.expect(TokenKind.OPERATOR, "Unexpected token!")
			this.eat()
			const right = this.parseExpression()

			const leftBind = this.bindTernaryOperand(left, `((0 + ${left}) > 0)`)
			const middleBind = this.bindTernaryOperand(middle)
			const rightBind = this.bindTernaryOperand(right)

			const ifTrue = `(('prefix' + ${leftBind} + ${middleBind}) - ('prefixfalse' + ${middleBind})) - 'prefixtrue')`
			const ifFalse = `(('prefix' + ${leftBind} + ${rightBind}) - ('prefixtrue' + ${rightBind})) - 'prefixfalse')`

			return `(${ifTrue} + ${ifFalse})`
		}

		return left
	}

	private parseOrExpression(): Expression {
		let left = this.parseAndExpression()
		while (this.isOperator("||")) {
			this.eat()
			left = `(${left} or ${this.parseAndExpression()})`
		}
		return left
	}

	private parseAndExpression(): Expression {
		let left = this.parseComparisonExpression()
		while (this.isOperator("&&")) {
			this.eat()
			left = `(${left} and ${this.parseComparisonExpression()})`
		}
		return left
	}

	private parseComparisonExpression(): Expression {
		let left = this.parseAdditiveExpression()

		while (this.at()?.kind === TokenKind.OPERATOR && COMPARISON_OPS.has(this.at().value as string)) {
			const op = this.eat().value as string
			const right = this.parseAdditiveExpression()

			switch (op) {
				case "==":
					left = `(${left} = ${right})`
					break
				case "!=":
					left = `(not (${left} = ${right}))`
					break
				case ">=":
				case "<=":
					left = `((${left} ${op[0]} ${right}) or (${left} = ${right}))`
					break
				default:
					left = `(${left} ${op} ${right})`
			}
		}

		return left
	}

	private parseAdditiveExpression(): Expression {
		let left = this.parseMultiplicativeExpression()

		while (this.at()?.kind === TokenKind.OPERATOR && ADDITIVE_OPS.has(this.at().value as string)) {
			const op = this.eat().value
			left = `(${left} ${op} ${this.parseMultiplicativeExpression()})`
		}

		return left
	}

	private parseMultiplicativeExpression(): Expression {
		let left = this.parsePrimaryExpression()

		while (this.at()?.kind === TokenKind.OPERATOR && MULTIPLICATIVE_OPS.has(this.at().value as string)) {
			const op = this.eat().value
			const right = this.parsePrimaryExpression()

			if (op === "%") {
				const cacheKey = `expr:${left}%${right}`
				let cached = this.cache.get(cacheKey) as Expression | undefined
				if (!cached) {
					cached = RandomBindingString()
					this.genBindings.push({
						source: `(${left} - (${left} / ${right} * ${right}))`,
						target: cached,
					})
					this.cache.set(cacheKey, cached)
				}
				left = cached
			} else {
				left = `(${left} ${op} ${right})`
			}
		}

		return left
	}

	private parsePrimaryExpression(): Expression {
		const token = this.at()

		switch (token?.kind) {
			case TokenKind.WORD:
				return this.parseCallableOrLiteral(this.eat())

			case TokenKind.OPEN_PARENTHESIS: {
				this.eat()
				const value = this.parseExpression()
				this.expect(TokenKind.CLOSE_PARENTHESIS, "Unexpected token!")
				this.eat()
				return `(${value})`
			}

			case TokenKind.INT:
				return String(Number(this.eat().value))

			case TokenKind.VARIABLE:
			case TokenKind.STRING:
				return this.eat().value as string

			case TokenKind.TEMPLATE_STRING: {
				const parts = (this.eat().value as TSToken[]).map(part => {
					if (part.kind === TSTokenKind.STRING) return part.tokens.value

					const savedTokens = this.tokens
					const savedPosition = this.position
					this.tokens = part.tokens
					this.position = 0

					const expr = this.parseExpression()

					this.tokens = savedTokens
					this.position = savedPosition
					return expr
				})
				return parts.length === 1 ? (parts[0] as string) : `(${parts.join(" + ")})`
			}

			case TokenKind.OPERATOR: {
				if (token.value === "-" || token.value === "+") {
					let negative = false
					while (this.isOperator("-") || this.isOperator("+")) {
						if (this.eat().value === "-") negative = !negative
					}
					const value = this.parsePrimaryExpression()
					return negative ? `(0 - ${value})` : value
				}

				if (token.value === "!") {
					let negate = false
					while (this.isOperator("!")) {
						this.eat()
						negate = !negate
					}
					const value = this.parsePrimaryExpression()
					return negate ? `(not ${value})` : value
				}
			}
			// fallthrough
			default:
				this.expect(TokenKind.INT, "Unexpected token!")
				return token.value as string
		}
	}

	private parseCallableOrLiteral(callerToken: Token): Expression {
		if (this.at()?.kind === TokenKind.OPEN_PARENTHESIS) {
			this.eat()
			const args: Expression[] = []

			if (this.at()?.kind === TokenKind.COMMA) {
				this.expect(TokenKind.INT, "Unexpected token!")
			}

			if (this.at()?.kind !== TokenKind.CLOSE_PARENTHESIS) {
				args.push(this.parseExpression())

				while (this.at()?.kind === TokenKind.COMMA) {
					this.eat()
					if (this.at()?.kind === TokenKind.CLOSE_PARENTHESIS) {
						this.expect(TokenKind.INT, "Unexpected token!")
					}
					args.push(this.parseExpression())
				}
			}

			this.expect(TokenKind.CLOSE_PARENTHESIS, "Unexpected token!")
			this.eat()

			const cacheKey = `func:${callerToken.value}(${args.join(", ")})`
			if (this.cache.has(cacheKey)) return this.cache.get(cacheKey) as Expression

			const ret = this.functionCall(callerToken.value as string, ...args)
			this.cache.set(cacheKey, ret)
			return ret
		}

		if (callerToken.kind !== TokenKind.WORD && this.at()?.kind !== TokenKind.OPERATOR) {
			this.expect(TokenKind.WORD, "Unexpected token!")
		}

		this.warn(
			`Implicit string literal '${callerToken.value}'. Use quoted string ('${callerToken.value}') for clarity!`,
			callerToken,
		)
		return callerToken.value as string
	}

	private functionCall(name: string, ...params: Expression[]): Expression {
		const func = FunctionMap.get(name.toLowerCase())
		if (!func) {
			this.expect(TokenKind.WORD, "Function not found!")
			return ""
		}

		const { genBindings, value, doNotAddParentesis } = func(...params)
		if (genBindings) this.genBindings.push(...genBindings)
		return doNotAddParentesis ? value : `(${value})`
	}

	private expect(kind: TokenKind, err: string) {
		const prev = this.at() || this.last()
		if (!prev || prev.kind !== kind) {
			Parser.hasError = true
			throw new Error(`\x1b[31m${this.getPointer(prev)}\n[ERROR]: ${err}\x1b[0m - Expected ${TokenKind[kind]}`)
		}
	}

	private warn(err: string, token?: Token) {
		const prev = token || this.at()
		console.warn(`\x1b[33mwarn:${this.getPointer(prev, true)}\n[WARNING]: ${err}\x1b[0m`)
	}

	private getPointer(token?: Token, isWarn = false) {
		const pad = isWarn ? 5 : 7
		if (!token) return `${this.input}\n${" ".repeat(pad)}^`
		return `${this.input}\n${" ".repeat(token.start + pad)}${"^".repeat(Math.max(1, token.length))}`
	}

	out(): { gen?: BindingItem[]; out: Expression; cache: Map<string, unknown> } {
		return {
			out: `(${this.output})`,
			cache: this.cache,
			gen: this.genBindings.map(({ source, target }) => ({
				binding_type: BindingType.VIEW,
				source_property_name: `(${source})`,
				target_property_name: `${target}` as `#${string}`,
			})),
		}
	}
}
