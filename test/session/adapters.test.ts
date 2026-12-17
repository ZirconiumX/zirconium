import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as baileys from 'baileys'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resolveEngine } from '../../src/core/engine.js'
import { createSession } from '../../src/session/index.js'
import { SqliteSessionStore } from '../../src/session/sqlite.js'

let directory: string

const hasNodeSqlite = await import('node:sqlite').then(
   () => true,
   () => false
)

beforeEach(async () => {
   directory = await mkdtemp(join(tmpdir(), 'zirconium-adapters-'))
})

afterEach(async () => {
   await rm(directory, { recursive: true, force: true })
})

async function installed(name: string): Promise<boolean> {
   try {
      await import(name)
      return true
   } catch {
      return false
   }
}

describe.skipIf(!hasNodeSqlite)('sqlite session', () => {
   it('round-trips values including buffers', async () => {
      const store = await SqliteSessionStore.create(join(directory, 'session.sqlite'), 'bot')
      try {
         const value = { a: 1, buf: Buffer.from('hello'), nested: { list: [1, 2, 3] } }
         await store.write('creds', value)
         const read = (await store.read('creds')) as typeof value
         expect(read.a).toBe(1)
         expect(Buffer.isBuffer(read.buf)).toBe(true)
         expect(read.buf.toString()).toBe('hello')
         expect(read.nested.list).toEqual([1, 2, 3])
         expect(await store.read('missing')).toBeNull()
         await store.delete('creds')
         expect(await store.read('creds')).toBeNull()
      } finally {
         store.close()
      }
   })

   it('lists the ids stored for a key type', async () => {
      const store = await SqliteSessionStore.create(join(directory, 'session.sqlite'), 'bot')
      try {
         await store.write('pre-key-1', {})
         await store.write('pre-key-2', {})
         await store.write('session-other', {})
         const ids: string[] = []
         for await (const id of store.listIds('pre-key')) ids.push(id)
         expect(ids.sort()).toEqual(['1', '2'])
      } finally {
         store.close()
      }
   })

   it('clears only its own namespace', async () => {
      const path = join(directory, 'session.sqlite')
      const first = await SqliteSessionStore.create(path, 'first')
      const second = await SqliteSessionStore.create(path, 'second')
      try {
         await first.write('creds', { who: 'first' })
         await second.write('creds', { who: 'second' })
         await first.clear()
         expect(await first.read('creds')).toBeNull()
         expect(await second.read('creds')).toEqual({ who: 'second' })
      } finally {
         first.close()
         second.close()
      }
   })

   it('works as a Client session backend', async () => {
      const path = join(directory, 'session.sqlite')
      const engine = resolveEngine([baileys])
      const session = await createSession(engine, { type: 'sqlite', session: 'bot', config: path })
      expect(session.state.creds).toBeTruthy()
      await session.saveCreds()

      const again = await createSession(engine, { type: 'sqlite', session: 'bot', config: path })
      expect(again.state.creds).toEqual(session.state.creds)
      ;(again.store as SqliteSessionStore).close()
      ;(session.store as SqliteSessionStore).close()
   })

   it('requires a connection string', async () => {
      await expect(
         createSession(resolveEngine([baileys]), { type: 'sqlite', session: 'bot' })
      ).rejects.toMatchObject({ code: 'NO_SESSION' })
   })
})

describe('optional session adapters', () => {
   const cases: {
      type: 'mongo' | 'redis' | 'postgres' | 'mysql'
      module: string
      config: string
   }[] = [
      { type: 'mongo', module: 'mongodb', config: 'mongodb://localhost:27017' },
      { type: 'redis', module: 'ioredis', config: 'redis://localhost:6379' },
      { type: 'postgres', module: 'pg', config: 'postgres://localhost/test' },
      { type: 'mysql', module: 'mysql2/promise', config: 'mysql://localhost/test' }
   ]

   for (const item of cases) {
      it(`${item.type} explains the missing package`, async () => {
         if (await installed(item.module)) return
         await expect(
            createSession(resolveEngine([baileys]), {
               type: item.type,
               session: 'bot',
               config: item.config
            })
         ).rejects.toMatchObject({
            code: 'NO_SESSION',
            message: expect.stringContaining(`npm install ${item.module.split('/')[0]}`)
         })
      })
   }
})
