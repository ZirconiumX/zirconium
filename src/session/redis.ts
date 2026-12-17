import type { SessionStore } from './types.js'
import { assertConfig, loadAdapter, sessionKey } from './adapter.js'
import { jsonReplacer, jsonReviver } from './codec.js'

interface RedisClient {
   get(key: string): Promise<string | null>
   set(key: string, value: string): Promise<unknown>
   del(...keys: string[]): Promise<unknown>
   scan(cursor: string, ...args: string[]): Promise<[string, string[]]>
}

type RedisModule = { default: new (url: string) => RedisClient }

/**
 * Redis session store (JSON values, one key per entry).
 */
export class RedisSessionStore implements SessionStore {
   private constructor(
      private readonly client: RedisClient,
      private readonly prefix: string
   ) {}

   static async create(config: string, session: string): Promise<RedisSessionStore> {
      const url = assertConfig(config, 'redis')
      const { default: Redis } = await loadAdapter<RedisModule>('ioredis')
      return new RedisSessionStore(new Redis(url), session)
   }

   async read(key: string): Promise<unknown | null> {
      const raw = await this.client.get(sessionKey(this.prefix, key))
      return raw === null ? null : JSON.parse(raw, jsonReviver)
   }

   async write(key: string, value: unknown): Promise<void> {
      await this.client.set(sessionKey(this.prefix, key), JSON.stringify(value, jsonReplacer))
   }

   async delete(key: string): Promise<void> {
      await this.client.del(sessionKey(this.prefix, key))
   }

   async *listIds(type: string): AsyncIterable<string> {
      const prefix = `${sessionKey(this.prefix, type)}-`
      let cursor = '0'
      do {
         const [next, keys] = await this.client.scan(
            cursor,
            'MATCH',
            `${sessionKey(this.prefix, type)}-*`,
            'COUNT',
            '100'
         )
         cursor = next
         for (const key of keys) yield key.slice(prefix.length)
      } while (cursor !== '0')
   }

   async clear(): Promise<void> {
      let cursor = '0'
      do {
         const [next, keys] = await this.client.scan(
            cursor,
            'MATCH',
            `${this.prefix}:*`,
            'COUNT',
            '100'
         )
         cursor = next
         if (keys.length) await this.client.del(...keys)
      } while (cursor !== '0')
   }

   async disconnect(): Promise<void> {
      const client = this.client as RedisClient & { quit?: () => Promise<unknown> }
      await client.quit?.()
   }
}
