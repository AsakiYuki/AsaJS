@AGENTS.md

# CLAUDE.md

Claude Code quick reference for **AsaJS** (full architecture, module map, and security rules are imported above from `AGENTS.md`).

## Essential Commands

- **Type-check safely (no side effects on game folders):** `./node_modules/.bin/tsc --noEmit`
- **Build package (`dist/js`, `dist/types`):** `bun run build`
- **Run sample pack (`test/app.ts`):** `bun run test` *(Note: runs `beforeExit` pack build, creates `asajs.config.js` if absent, and links/enables the pack in local Minecraft Bedrock gamedata when configured)*

## Critical Rules

1. **ESM `NodeNext` Imports:** Always use `.js` extensions in relative imports inside `src/` and `config.d.ts`.
2. **Code Style:** Tabs, double quotes, no semicolons, strict TypeScript (`no @ts-ignore`).
3. **Generated Files:** Never hand-edit `src/analyzer/vanilladefs.ts`, `src/types/vanilla/*`, `src/types/enums/Items.ts`, or schema-generated files in `src/types/enums/*`—edit the generator in `scripts/` instead (`ArrayName.ts`, `Operation.ts`, and `SmartAnimation.ts` are handwritten exceptions).
4. **Security Boundaries:** Use `SafePath.ts` (`assertSafeName`, `resolveContainedPath`, `isSafeRegularFile`, `isForbiddenKey`) for all filesystem and dynamic-key operations, `JSON.stringify()` in all TypeScript code generators, and `lstat().isSymbolicLink()` before unlinking gamedata targets.
