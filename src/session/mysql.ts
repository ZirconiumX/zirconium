import { assertConfig, escapeLike, loadAdapter, sessionKey } from './adapter.js'
import { jsonReplacer, jsonReviver } from './codec.js'
import type { SessionStore } from './types.js'

interface MySqlPool {
   query(sql: string, params?: unknown[]): Promise<[Record<string, unknown>[], unknown]>
   end(): Promise<void>
}

type MySqlModule = {
   default?: { createPool(options: { uri: string }): MySqlPool }
   createPool?: (options: { uri: string }) => MySqlPool
}

/**
 * MySQL session store.
 */
export class MySqlSessionStore implements SessionStore {
   private constructor(
      private readonly pool: MySqlPool,
      private readonly prefix: string
   ) {}

   static async create(config: string, session: string): Promise<MySqlSessionStore> {
      const uri = assertConfig(config, 'mysql')
      const module = await loadAdapter<MySqlModule>('mysql2/promise', 'mysql2')
      const createPool = module.default?.createPool ?? module.createPool
      if (!createPool) throw new Error('The "mysql2" package did not expose createPool.')
      const pool = createPool({ uri })
      await pool.query(
         'CREATE TABLE IF NOT EXISTS zirconium_sessions (session_key VARCHAR(255) PRIMARY KEY, value LONGTEXT NOT NULL)'
      )
      return new MySqlSessionStore(pool, session)
   }

   async read(key: string): Promise<unknown | null> {
      const [rows] = await this.pool.query(
         'SELECT value FROM zirconium_sessions WHERE session_key = ?',
         [sessionKey(this.prefix, key)]
      )
      const value = rows[0]?.value
      return typeof value === 'string' ? JSON.parse(value, jsonReviver) : null
   }

   async write(key: string, value: unknown): Promise<void> {
      await this.pool.query(
         'INSERT INTO zirconium_sessions (session_key, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
         [sessionKey(this.prefix, key), JSON.stringify(value, jsonReplacer)]
      )
   }

   async delete(key: string): Promise<void> {
      await this.pool.query('DELETE FROM zirconium_sessions WHERE session_key = ?', [
         sessionKey(this.prefix, key)
      ])
   }

   async *listIds(type: string): AsyncIterable<string> {
      const prefix = `${sessionKey(this.prefix, type)}-`
      const [rows] = await this.pool.query(
         "SELECT session_key FROM zirconium_sessions WHERE session_key LIKE ? ESCAPE '\\\\'",
         [`${escapeLike(sessionKey(this.prefix, type))}-%`]
      )
      for (const row of rows) {
         yield (row.session_key as string).slice(prefix.length)
      }
   }

   async clear(): Promise<void> {
      await this.pool.query(
         "DELETE FROM zirconium_sessions WHERE session_key LIKE ? ESCAPE '\\\\'",
         [`${escapeLike(this.prefix)}:%`]
      )
   }

   async close(): Promise<void> {
      await this.pool.end()
   }
}
