# Sessions

Session storage keeps the authentication state (credentials and Signal keys) between restarts. Choose a backend with `create_session`:

```js
create_session: {
   type: 'local' | 'sqlite' | 'mongo' | 'redis' | 'postgres' | 'mysql',
   session: 'bot',        // folder name or key prefix
   config: '...'          // connection string / file path (not needed for local)
}
```

`session` names the storage location: a folder for the local backend, or a key prefix for the others. `config` holds the connection string or file path and is not needed for local storage.

## Local (default)

```js
create_session: { type: 'local', session: 'session' }
```

The local backend stores one JSON file per key in `session/`. File names and JSON encoding are compatible with Baileys' `useMultiFileAuthState`, so an existing Baileys session can be reused, and Baileys can read the files back. Writes are atomic: data is written to a `*.tmp` file and then renamed into place.

## SQLite

```js
create_session: { type: 'sqlite', session: 'bot', config: 'data/session.sqlite' }
```

SQLite storage uses the built-in `node:sqlite` module (Node >= 22.5), so it needs no extra dependency.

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

Drivers are optional peer dependencies, loaded lazily. When a package is missing, Zirconium throws a `ZirconiumError` with code `NO_SESSION` that names the package to install.

Every key is namespaced as `${session}:${key}`, so several bots can share one database.

## Custom backend

Implement `SessionStore` and pass it to `useStoreAuthState` (these are exported internals, not yet part of the public API, but the interface is stable):

```ts
interface SessionStore {
   read(key: string): Promise<unknown | null>
   write(key: string, value: unknown): Promise<void>
   delete(key: string): Promise<void>
   clear(): Promise<void>
   listIds?(type: string): AsyncIterable<string>
}
```

`listIds(type)` is optional. Baileys uses it to enumerate the stored keys of a Signal key type, for example to clean up `message-secret` records. Every bundled adapter implements it: the SQLite, MongoDB, Redis, PostgreSQL and MySQL stores query their namespaced keys, while the local store keeps one file per key inside the session folder and lists the files whose `<type>-` prefix matches.

Buffer values are encoded with the same JSON codec Baileys uses (`BufferJSON` compatible), so a store that persists JSON strings round-trips media keys correctly.

## Lifecycle

- `client.logout()` logs out from WhatsApp and clears the session.
- `client.close()` closes the socket but keeps the session.
- When a disconnect reports `loggedOut`, the session is cleared automatically.
