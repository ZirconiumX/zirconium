# Contributing

Thanks for helping with Zirconium. This guide covers the development workflow, the test layout, code style and how changes reach `main`.

## Before you start

- For a bug, open an issue using the bug report form.
- For a large feature, refactor or new adapter, open an issue or discussion first so the design can be agreed on before you write code.
- Small fixes and documentation improvements can go straight to a pull request.

## Requirements

- Node.js 20 or newer (SQLite sessions require 22.5 or newer)
- npm
- FFmpeg for sticker, voice note and image conversion tests
- Optional: MongoDB, Redis, PostgreSQL and MySQL if you want to run the adapter integration tests

## Setup

```bash
git clone https://github.com/ZirconiumX/zirconium.git
cd zirconium
npm install
```

Run the checks before pushing:

| Command                 | Purpose                                      |
| ----------------------- | -------------------------------------------- |
| `npm run lint`          | Biome lint and format check                  |
| `npm run lint:fix`      | Biome with safe fixes                        |
| `npm run format`        | Biome formatter                              |
| `npm run typecheck`     | `tsc --noEmit`                               |
| `npm run typecheck:api` | Compile-time lock of the public type surface  |
| `npm test`              | Vitest                                       |
| `npm run test:coverage` | Vitest with coverage thresholds              |
| `npm run build`         | `tsup` (ESM and declarations)                 |

CI runs lint, typecheck, the API typecheck, tests and the build on Node 20, 22 and 24, plus a job that runs the session adapter integration tests against service containers.

## Test layout

`test/` mirrors `src/`:

```
src/core/       -> test/core/
src/message/    -> test/message/
src/messaging/  -> test/messaging/
src/plugins/    -> test/plugins/
src/session/    -> test/session/
```

Additional checks:

- `test/api-surface.test.ts` snapshots every runtime export of the main and subpath entries.
- `test/types/api.ts` locks the public types and is checked by `npm run typecheck:api`.
- `test/__snapshots__/` holds the API snapshot.
- `test/example.test.ts` checks the example bot.

Add a test next to the mirrored module for every behavior change. Prefer focused unit tests; the adapter integration tests only run when database URLs are provided (`MONGO_URL`, `REDIS_URL`, `POSTGRES_URL`, `MYSQL_URL`).

## Style

Formatting is enforced by Biome (`biome.json`):

- 3-space indentation, line width 100
- Single quotes
- No semicolons except where required
- No trailing commas

Other conventions:

- ESM only, with explicit `.js` extensions in relative imports.
- TypeScript `strict`; avoid `any` in public APIs and use `unknown` with type guards instead.
- Keep changes consistent with the surrounding module structure and naming.

## Commits and pull requests

1. Fork the repository and branch from `main`.
2. Write focused commits. The history uses prefixes such as `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:` and `ci:`.
3. Fill in the pull request template: summary, related issue, type of change and checklist.
4. Keep a pull request to one concern. Update `CHANGELOG.md` for user-visible changes and the docs under `docs/` for behavior changes.
5. Make sure CI is green. A maintainer reviews and merges; releases follow [`.github/RELEASE_CHECKLIST.md`](./.github/RELEASE_CHECKLIST.md).

Never include session files, credentials, `.env` contents or personal chats in a commit or issue.

## API stability

The public API is locked on purpose:

- `test/api-surface.test.ts` snapshots the runtime exports.
- `test/types/api.ts` locks the exported types.

If a change intentionally adds, removes or renames a public export, update the snapshot (`npx vitest run -u`) and the type lock in the same pull request, and explain it in the PR and the changelog. Do not regenerate snapshots just to make CI pass. While the project is on `0.x`, a minor release may still contain breaking changes, but they must be deliberate and documented.

## Adding a plugin

A plugin is an ESM file inside the bot's `plugsdir` (default `plugins/`) that exports `run`:

```js
export const run = {
   usage: ['hello'],
   category: 'example',
   async: async (m, { client }) => {
      await client.reply(m.chat, 'Hello!', m)
   }
}
```

- Example plugins live in [`example/plugins/`](./example/plugins) and are documented in [`docs/plugins.md`](./docs/plugins.md).
- A file may export an array of plugins; entries without `usage` run on every message.
- If you change plugin loading, guards or the executor, add tests under `test/plugins/` and update the plugin documentation.

## Adding a session adapter

1. Implement `SessionStore` in `src/session/<name>.ts` (`read`, `write`, `delete`, `clear`, and `listIds` where possible).
2. Register the factory in `src/session/registry.ts` and lazily load the driver in `src/session/adapter.ts`.
3. Add the driver as an optional peer dependency in `package.json` (with `peerDependenciesMeta.<driver>.optional = true`).
4. Document the connection string in `docs/sessions.md`.
5. Add unit tests in `test/session/adapters.test.ts` and, when a server is involved, integration coverage in `test/session/adapters.integration.test.ts`.

## License

By contributing you agree that your changes are licensed under the [MIT License](./LICENSE).
