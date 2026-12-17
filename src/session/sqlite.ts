import type { SessionStore } from './types.js'
import { ZirconiumError } from '../core/errors.js'
import { assertConfig, escapeLike, sessionKey } from './adapter.js'
import { jsonReplacer, jsonReviver } from './codec.js'

interface SqliteStatement {
   run(...params: unknown[]): unknown
   get(...params: unknown[]): unknown
   all(...params: unknown[]): unknown[]
}

interface SqliteDatabase {
   exec(sql: string): void
   prepare(sql: string): SqliteStatement
   close(): void
}

/**
 * SQLite session store backed by the built-in node:sqlite module (Node >= 22.5).
 */
export class SqliteSessionStore implements SessionStore {
   private constructor(
      private readonly db: SqliteDatabase,
      private readonly prefix: string
   ) {}

   static async create(config: string, session: string): Promise<SqliteSessionStore> {
      const path = assertConfig(config, 'sqlite')
      let module: { DatabaseSync: new (path: string) => SqliteDatabase }
      try {
         module = (await import('node:sqlite')) as unknown as {
            DatabaseSync: new (path: string) => SqliteDatabase
         }
      } catch (error) {
         throw new ZirconiumError(
            'SQLite sessions require Node.js >= 22.5 (node:sqlite).',
            'NO_SESSION',
            { cause: error }
         )
      }
      const db = new module.DatabaseSync(path)
      db.exec(
         'CREATE TABLE IF NOT EXISTS zirconium_sessions (session_key TEXT PRIMARY KEY, value TEXT NOT NULL)'
      )
      return new SqliteSessionStore(db, session)
   }

   async read(key: string): Promise<unknown | null> {
      const row = this.db
         .prepare('SELECT value FROM zirconium_sessions WHERE session_key = ?')
         .get(sessionKey(this.prefix, key)) as { value?: string } | undefined
      return row?.value ? JSON.parse(row.value, jsonReviver) : null
   }

   async write(key: string, value: unknown): Promise<void> {
      this.db
         .prepare(
            'INSERT INTO zirconium_sessions (session_key, value) VALUES (?, ?) ON CONFLICT(session_key) DO UPDATE SET value = excluded.value'
         )
         .run(sessionKey(this.prefix, key), JSON.stringify(value, jsonReplacer))
   }

   async delete(key: string): Promise<void> {
      this.db
         .prepare('DELETE FROM zirconium_sessions WHERE session_key = ?')
         .run(sessionKey(this.prefix, key))
   }

   async *listIds(type: string): AsyncIterable<string> {
      const prefix = `${sessionKey(this.prefix, type)}-`
      const rows = this.db
         .prepare("SELECT session_key FROM zirconium_sessions WHERE session_key LIKE ? ESCAPE '\\'")
         .all(`${escapeLike(sessionKey(this.prefix, type))}-%`) as { session_key: string }[]
      for (const row of rows) {
         yield row.session_key.slice(prefix.length)
      }
   }

   async clear(): Promise<void> {
      this.db
         .prepare("DELETE FROM zirconium_sessions WHERE session_key LIKE ? ESCAPE '\\'")
         .run(`${escapeLike(this.prefix)}:%`)
   }

   close(): void {
      this.db.close()
   }
}
