import { assertConfig, escapeLike, loadAdapter, sessionKey } from './adapter.js'
import { jsonReplacer, jsonReviver } from './codec.js'
import type { SessionStore } from './types.js'

interface PgPool {
   query(sql: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>
   end(): Promise<void>
}

type PgModule = {
   default?: { Pool: new (options: { connectionString: string }) => PgPool }
   Pool?: new (options: { connectionString: string }) => PgPool
}

/**
 * PostgreSQL session store.
 */
export class PostgresSessionStore implements SessionStore {
   private constructor(
      private readonly pool: PgPool,
      private readonly prefix: string
   ) {}

   static async create(config: string, session: string): Promise<PostgresSessionStore> {
      const connectionString = assertConfig(config, 'postgres')
      const module = await loadAdapter<PgModule>('pg')
      const Pool = module.default?.Pool ?? module.Pool
      if (!Pool) throw new Error('The "pg" package did not expose a Pool export.')
      const pool = new Pool({ connectionString })
      await pool.query(
         'CREATE TABLE IF NOT EXISTS zirconium_sessions (session_key TEXT PRIMARY KEY, value TEXT NOT NULL)'
      )
      return new PostgresSessionStore(pool, session)
   }

   async read(key: string): Promise<unknown | null> {
      const result = await this.pool.query(
         'SELECT value FROM zirconium_sessions WHERE session_key = $1',
         [sessionKey(this.prefix, key)]
      )
      const value = result.rows[0]?.value
      return typeof value === 'string' ? JSON.parse(value, jsonReviver) : null
   }

   async write(key: string, value: unknown): Promise<void> {
      await this.pool.query(
         'INSERT INTO zirconium_sessions (session_key, value) VALUES ($1, $2) ON CONFLICT (session_key) DO UPDATE SET value = EXCLUDED.value',
         [sessionKey(this.prefix, key), JSON.stringify(value, jsonReplacer)]
      )
   }

   async delete(key: string): Promise<void> {
      await this.pool.query('DELETE FROM zirconium_sessions WHERE session_key = $1', [
         sessionKey(this.prefix, key)
      ])
   }

   async *listIds(type: string): AsyncIterable<string> {
      const prefix = `${sessionKey(this.prefix, type)}-`
      const result = await this.pool.query(
         "SELECT session_key FROM zirconium_sessions WHERE session_key LIKE $1 ESCAPE '\\'",
         [`${escapeLike(sessionKey(this.prefix, type))}-%`]
      )
      for (const row of result.rows) {
         yield (row.session_key as string).slice(prefix.length)
      }
   }

   async clear(): Promise<void> {
      await this.pool.query(
         "DELETE FROM zirconium_sessions WHERE session_key LIKE $1 ESCAPE '\\'",
         [`${escapeLike(this.prefix)}:%`]
      )
   }

   async close(): Promise<void> {
      await this.pool.end()
   }
}
