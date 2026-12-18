# Sessions

A session keeps the authentication state between restarts: the WhatsApp
credentials plus the Signal keys (identity, pre-keys, sender keys, app state and
so on). Zirconium stores this state through a `SessionStore`, a small key-value
interface with several bundled backends.

## Configuration

Set `create_session` in the `Client` options:

```js
create_session: {
   type: 'local',      // local | sqlite | mongo | redis | postgres | mysql
   session: 'bot',     // folder name or key prefix
   config: '...'       // connection string or file path (not used by local)
}
```

| Field     | Type          | Default     | Description                                                              |
| --------- | ------------- | ----------- | ------------------------------------------------------------------------ |
| `type`    | `SessionType` | `'local'`   | Storage backend.                                                         |
| `session` | `string`      | `'session'` | Session name: the folder for local storage, or the key prefix for the rest. |
| `config`  | `unknown`     | -           | Connection string or adapter-specific configuration. Required by every backend except local. |

The defaults apply when `create_session` is omitted entirely. `config` is
converted with `String(config ?? '')` before it reaches the backend. The
`SessionOptions` type also declares `number` and `owner` fields, which the
session layer does not use.

`createSession(engine, options?)` is exported from the package root for code
that builds the authentication state outside `Client`. It returns a
`SessionHandle`:

```ts
interface SessionHandle {
   state: AuthenticationState
   saveCreds: () => Promise<void>
   store: SessionStore
}
```

## SessionStore interface

Every backend implements this contract:

```ts
interface SessionStore {
   read(key: string): Promise<unknown | null>
   write(key: string, value: unknown): Promise<void>
   delete(key: string): Promise<void>
   clear(): Promise<void>
   listIds?(type: string): AsyncIterable<string>
}
```

The authentication bridge stores:

- `creds` for the WhatsApp credentials.
- `<type>-<id>` for each Signal key, for example `pre-key-12` or
  `session-<address>`.

`listIds(type)` yields the stored ids of a Signal key type. Baileys uses it to
enumerate records such as `message-secret` for cleanup. It is optional because
not every backend can enumerate keys efficiently, but every bundled adapter
implements it.

Values stored as JSON strings (local, SQLite, Redis, PostgreSQL and MySQL) use
a codec compatible with Baileys' `BufferJSON`. Buffers become
`{ type: 'Buffer', data: '<base64>' }` and are restored on read, so these
backends round-trip media keys correctly. MongoDB stores the value as a BSON
document instead.

## Backends

| Type       | `config`                              | Driver          |
| ---------- | ------------------------------------- | --------------- |
| `local`    | not used                              | none            |
| `sqlite`   | Database file path                    | `node:sqlite`   |
| `mongo`    | MongoDB connection string             | `mongodb`       |
| `redis`    | Redis connection string               | `ioredis`       |
| `postgres` | PostgreSQL connection string          | `pg`            |
| `mysql`    | MySQL connection string               | `mysql2`        |

Drivers other than `node:sqlite` are optional peer dependencies, loaded
lazily:

```bash
npm install mongodb    # only the drivers you use
```

When a driver is missing, Zirconium throws a `ZirconiumError` with code
`NO_SESSION` that names the package to install. The same code is used when a
connection string is missing or the session type is not registered.

The database backends namespace every key as `${session}:${key}`, so several
bots can share one database as long as they use different `session` names. The
local backend uses the `session` name as its directory instead.

### Local (default)

```js
create_session: { type: 'local', session: 'session' }
```

`LocalSessionStore` stores one JSON file per key in the `session` directory.
`config` is ignored. File names follow Baileys' multi-file naming: `/` and `\`
become `__`, `:` becomes `-`, and `.json` is appended.

Writes are atomic: the data is written to a temporary file with a random suffix
and renamed into place. Writes to the same key are queued, so concurrent updates
cannot clobber each other. `clear()` removes the whole directory. `listIds(type)`
lists the files matching the `<type>-` prefix.

### SQLite

```js
create_session: { type: 'sqlite', session: 'bot', config: 'data/session.sqlite' }
```

`SqliteSessionStore` uses the built-in `node:sqlite` module, so it needs no
extra dependency. `config` is the database file path. It requires Node.js 22.5
or newer; otherwise Zirconium throws `NO_SESSION`. Rows are stored in the
`zirconium_sessions` table (`session_key TEXT PRIMARY KEY, value TEXT NOT NULL`).

### MongoDB

```js
create_session: { type: 'mongo', session: 'bot', config: 'mongodb://localhost:27017/bot' }
```

`MongoSessionStore` keeps one document per key in the `zirconium_sessions`
collection: `{ _id: '<session>:<key>', value }`. The database comes from the
connection string, so include its name in the URL. Requires the `mongodb`
package.

### Redis

```js
create_session: { type: 'redis', session: 'bot', config: 'redis://localhost:6379' }
```

`RedisSessionStore` stores each value as a JSON string under
`${session}:${key}`. It enumerates keys with `SCAN MATCH` for `listIds` and
`clear`. Requires the `ioredis` package. `RedisSessionStore.disconnect()` closes
the client.

### PostgreSQL

```js
create_session: { type: 'postgres', session: 'bot', config: 'postgres://user:pass@localhost:5432/bot' }
```

`PostgresSessionStore` uses the same `zirconium_sessions` table layout as
SQLite and creates it when it does not exist. Requires the `pg` package.
`PostgresSessionStore.close()` ends the pool.

### MySQL

```js
create_session: { type: 'mysql', session: 'bot', config: 'mysql://user:pass@localhost:3306/bot' }
```

`MySqlSessionStore` creates a `zirconium_sessions` table with
`session_key VARCHAR(255) PRIMARY KEY` and `value LONGTEXT`. It loads
`mysql2/promise` from the `mysql2` package. `MySqlSessionStore.close()` ends the
pool.

Each backend class is also exported from the package root. `createSessionStore(type, options)`,
`registeredSessionTypes()` and `registerSession(type, factory)` are exported from
`@zirconiumx/zirconium/session`.

## Custom backend

Implement `SessionStore` and register a factory for the type:

```ts
import { registerSession, type SessionStore } from '@zirconiumx/zirconium/session'

class MemoryStore implements SessionStore {
   private readonly data = new Map<string, unknown>()

   async read(key: string): Promise<unknown | null> {
      const value = this.data.get(key)
      return value === undefined ? null : value
   }

   async write(key: string, value: unknown): Promise<void> {
      this.data.set(key, value)
   }

   async delete(key: string): Promise<void> {
      this.data.delete(key)
   }

   async clear(): Promise<void> {
      this.data.clear()
   }

   async *listIds(type: string): AsyncIterable<string> {
      for (const key of this.data.keys()) {
         if (key.startsWith(`${type}-`)) yield key.slice(type.length + 1)
      }
   }
}

// Runs before the client is created. This replaces the built-in "local"
// factory, so register only the type you intend to override.
registerSession('local', async () => new MemoryStore())
```

The factory receives `{ session, config }` and returns the store. A store can
also wrap a bundled one, for example to add logging or encryption around
`LocalSessionStore`.

## Lifecycle

1. On the first connect, the client builds the store and reads `creds`. If none
   are stored, it creates fresh credentials with the engine's `initAuthCreds()`.
2. When Baileys emits `creds.update`, `saveCreds()` writes `creds` back to the
   store.
3. Signal keys are read and written as `<type>-<id>`. Reading a missing key
   returns `null`; writing a falsy value deletes the key.
4. `listIds`, when the store implements it, is forwarded to Baileys' key store.
5. `client.logout()` logs out from WhatsApp and clears the store.
6. `client.close()` disconnects the socket but keeps the session.

Disconnects are handled by status code:

- `restartRequired` (515, common right after pairing) reconnects immediately.
- `loggedOut` (401) clears the session and reports a `LOGGED_OUT` error.
- `connectionReplaced` (440), `forbidden` (403) and `multideviceMismatch` (411)
  stop the connection without clearing the session.
- Every other code reconnects with exponential backoff, capped at 30 seconds.

## Session security

Session data is credentials: anyone who obtains it can act as the paired
account. A few properties follow from the implementation:

- Nothing is encrypted at rest. Values are JSON, with buffers encoded as
  base64. Protection must come from the filesystem or the database.
- For local storage, restrict the session directory to the account running the
  bot, keep it out of version control, and encrypt or exclude it from backups.
- For database storage, use a dedicated database and user with the narrowest
  permissions, enable TLS where the driver supports it, and keep the database
  off the public network.
- The `session` prefix separates keys inside one database. It is not an access
  control boundary: any client with the same database credentials can read all
  prefixes.
- Connection strings often contain passwords. Load them from environment
  variables instead of committing them.
- `logout()` and a `loggedOut` disconnect call `clear()`, but database backups
  and replicas may retain older copies. Treat the account as compromised if a
  session leaked, and revoke the linked device from WhatsApp.
- Pairing codes and QR payloads are equally sensitive during pairing.

## Reusing a Baileys multi-file session

The local backend is compatible with Baileys' `useMultiFileAuthState` in both
directions. Point `session` at an existing Baileys auth folder:

```js
create_session: { type: 'local', session: './baileys-auth' }
```

The compatibility comes from two details:

- The same file naming: `creds.json`, and `<type>-<id>.json` for Signal keys,
  with `/`, `\` and `:` rewritten as described above.
- The same `BufferJSON` encoding, so Baileys can read files written by
  Zirconium and Zirconium can read files written by Baileys.

One caveat: `listIds` derives ids from file names, so ids containing characters
that were rewritten for the filesystem (for example `/`) are returned in their
file-safe form.

The local store coordinates writes within one process, not across processes.
Do not run Baileys and Zirconium, or two Zirconium clients, against the same
session folder at the same time. Pair a new session (or copy the folder) instead
of sharing it.
