import { describe, expect, it } from 'vitest'
import {
   MongoSessionStore,
   MySqlSessionStore,
   PostgresSessionStore,
   RedisSessionStore,
   type SessionStore
} from '../../src/session/index.js'

const MONGO_URL = process.env.MONGO_URL
const REDIS_URL = process.env.REDIS_URL
const POSTGRES_URL = process.env.POSTGRES_URL
const MYSQL_URL = process.env.MYSQL_URL

type ClosableStore = SessionStore & {
   close?: () => Promise<void> | void
   disconnect?: () => Promise<void>
}

function prefix(): string {
   return `zirconium-test-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/**
 * The Mongo driver returns BSON Binary values instead of Buffers, so unwrap
 * either representation before comparing.
 */
function readBuffer(value: unknown): Buffer {
   if (Buffer.isBuffer(value)) return value
   const binary = value as { buffer?: Uint8Array } | null
   if (binary?.buffer) return Buffer.from(binary.buffer)
   return Buffer.from(value as Uint8Array)
}

async function shutdown(store: ClosableStore): Promise<void> {
   if (store.disconnect) {
      await store.disconnect()
      return
   }
   await store.close?.()
}

async function exercise(store: ClosableStore): Promise<void> {
   try {
      await store.write('creds', { buf: Buffer.from('hello'), n: 1 })
      const creds = (await store.read('creds')) as { buf: unknown; n: number } | null
      expect(creds).not.toBeNull()
      expect(creds?.n).toBe(1)
      expect(readBuffer(creds?.buf).toString()).toBe('hello')

      await store.write('pre-key-1', { id: 1 })
      await store.write('pre-key-2', { id: 2 })
      const ids: string[] = []
      if (store.listIds) {
         for await (const id of store.listIds('pre-key')) ids.push(id)
      }
      expect(ids.sort()).toEqual(['1', '2'])

      await store.delete('pre-key-1')
      expect(await store.read('pre-key-1')).toBeNull()

      await store.clear()
      expect(await store.read('creds')).toBeNull()
      expect(await store.read('pre-key-2')).toBeNull()
   } finally {
      await shutdown(store)
   }
}

describe.skipIf(!MONGO_URL)('mongo session adapter', () => {
   it('round-trips values, lists ids, deletes and clears', async () => {
      const store = await MongoSessionStore.create(MONGO_URL!, prefix())
      await exercise(store)
   })
})

describe.skipIf(!REDIS_URL)('redis session adapter', () => {
   it('round-trips values, lists ids, deletes and clears', async () => {
      const store = await RedisSessionStore.create(REDIS_URL!, prefix())
      await exercise(store)
   })
})

describe.skipIf(!POSTGRES_URL)('postgres session adapter', () => {
   it('round-trips values, lists ids, deletes and clears', async () => {
      const store = await PostgresSessionStore.create(POSTGRES_URL!, prefix())
      await exercise(store)
   })
})

describe.skipIf(!MYSQL_URL)('mysql session adapter', () => {
   it('round-trips values, lists ids, deletes and clears', async () => {
      const store = await MySqlSessionStore.create(MYSQL_URL!, prefix())
      await exercise(store)
   })
})
