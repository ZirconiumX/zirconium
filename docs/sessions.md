# Sessions

Session storage keeps the authentication state (creds + signal keys) between restarts.
Pick a backend with `create_session`:

```js
create_session: {
   type: 'local' | 'sqlite' | 'mongo' | 'redis' | 'postgres' | 'mysql',
   session: 'bot',        // folder name or key prefix
   config: '...'          // connection string / file path (not needed for local)
}
```

## Local (default)

```js
create_session: { type: 'local', session: 'session' }
```

One JSON file per key in `session/`. File names and JSON encoding are compatible with
Baileys' `useMultiFileAuthState`, so an existing Baileys session can be reused (and read
back by Baileys). Writes are atomic (`*.tmp` then rename).

## SQLite

```js
create_session: { type: 'sqlite', session: 'bot', config: 'data/session.sqlite' }
```

Uses the built-in `node:sqlite` module (Node >= 22.5), no extra dependency.

## Database adapters

| Type       | `config` example                    | Package   |
| ---------- | ----------------------------------- | --------- |
| `mongo`    | `mongodb://localhost:27017`         | `mongodb` |
| `redis`    | `redis://localhost:6379`            | `ioredis` |
| `postgres` | `postgres://user:pass@localhost/db` | `pg`      |
| `mysql`    | `mysql://user:pass@localhost/db`    | `mysql2`  |

```bash
npm install mongodb    # only the drivers you use
```

Drivers are optional peer dependencies loaded lazily. If the package is missing the error
is a `ZirconiumError` with code `NO_SESSION` telling you what to install.

Every key is namespaced as `${session}:${key}`, so several bots can share one database.

## Custom backend

Implement `SessionStore` and pass it to `useStoreAuthState` (exported internals are not
part of the public API yet, but the interface is stable):

```ts
interface SessionStore {
   read(key: string): Promise<unknown | null>
   write(key: string, value: unknown): Promise<void>
   delete(key: string): Promise<void>
   clear(): Promise<void>
   listIds?(type: string): AsyncIterable<string>
}
```

`listIds(type)` is optional. Baileys uses it to enumerate the stored keys of a Signal key
type, for example to clean up `message-secret` records. Every bundled adapter implements
it: the SQLite, MongoDB, Redis, PostgreSQL and MySQL stores query their namespaced keys,
while the local store keeps one file per key inside the session folder and lists the files
whose `<type>-` prefix matches.

Buffer values are encoded with the same JSON codec Baileys uses (`BufferJSON`
compatible), so a store that persists JSON strings round-trips media keys correctly.

## Lifecycle

- `client.logout()` logs out from WhatsApp and clears the session.
- `client.close()` closes the socket but keeps the session.
- On `loggedOut` disconnects the session is cleared automatically.
