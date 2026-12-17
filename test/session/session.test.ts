import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as baileys from 'baileys'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resolveEngine } from '../../src/core/engine.js'
import { ZirconiumError } from '../../src/core/errors.js'
import { createSession } from '../../src/session/index.js'
import { LocalSessionStore } from '../../src/session/local.js'

let directory: string

beforeEach(async () => {
   directory = await mkdtemp(join(tmpdir(), 'zirconium-'))
})

afterEach(async () => {
   await rm(directory, { recursive: true, force: true })
})

describe('LocalSessionStore', () => {
   it('round-trips values including buffers', async () => {
      const store = new LocalSessionStore(directory)
      const value = { a: 1, buf: Buffer.from('hello'), nested: { list: [1, 2, 3] } }
      await store.write('creds', value)
      const read = (await store.read('creds')) as typeof value
      expect(read.a).toBe(1)
      expect(Buffer.isBuffer(read.buf)).toBe(true)
      expect(read.buf.toString()).toBe('hello')
      expect(read.nested.list).toEqual([1, 2, 3])
   })

   it('returns null for a missing key', async () => {
      const store = new LocalSessionStore(directory)
      expect(await store.read('missing')).toBeNull()
   })

   it('deletes keys and clears the directory', async () => {
      const store = new LocalSessionStore(directory)
      await store.write('creds', { ok: true })
      await store.delete('creds')
      expect(await store.read('creds')).toBeNull()
      await store.write('creds', { ok: true })
      await store.clear()
      expect(await store.read('creds')).toBeNull()
   })

   it('handles concurrent writes to the same key', async () => {
      const store = new LocalSessionStore(directory)
      await Promise.all(Array.from({ length: 20 }, (_, index) => store.write('creds', { index })))
      const read = (await store.read('creds')) as { index: number }
      expect(read.index).toBeGreaterThanOrEqual(0)
      expect(read.index).toBeLessThan(20)
   })

   it('stays compatible with Baileys multi-file sessions', async () => {
      const engine = resolveEngine([baileys])
      const session = await createSession(engine, { type: 'local', session: directory })
      await session.saveCreds()

      const { state } = await baileys.useMultiFileAuthState(directory)
      expect(state.creds).toBeTruthy()
      expect(state.creds.registered).toBe(false)
   })

   it('persists signal keys through the auth state', async () => {
      const engine = resolveEngine([baileys])
      const session = await createSession(engine, { type: 'local', session: directory })
      await session.state.keys.set({
         'pre-key': { 1: { private: Buffer.from('a'), public: Buffer.from('b') } }
      })
      const keys = await session.state.keys.get('pre-key', ['1'])
      expect(Buffer.from(keys['1']!.private).toString()).toBe('a')
   })

   it('lists the ids stored for a key type', async () => {
      const engine = resolveEngine([baileys])
      const session = await createSession(engine, { type: 'local', session: directory })
      await session.state.keys.set({
         'pre-key': {
            1: { private: Buffer.from('a'), public: Buffer.from('b') },
            2: { private: Buffer.from('c'), public: Buffer.from('d') }
         },
         session: { other: Buffer.from('e') }
      })
      const ids: string[] = []
      for await (const id of session.state.keys.listIds!('pre-key')) ids.push(id)
      expect(ids.sort()).toEqual(['1', '2'])
   })

   it('round-trips app-state-sync-key records', async () => {
      const engine = resolveEngine([baileys])
      const session = await createSession(engine, { type: 'local', session: directory })
      await session.state.keys.set({
         'app-state-sync-key': {
            '1': { keyData: Buffer.from('key'), timestamp: 1 }
         }
      })
      const keys = await session.state.keys.get('app-state-sync-key', ['1'])
      expect(keys['1']).toBeTruthy()
      expect(Buffer.from(keys['1']!.keyData!).toString()).toBe('key')
   })
})

describe('resolveEngine', () => {
   it('rejects an empty engine list', () => {
      expect(() => resolveEngine([])).toThrowError(ZirconiumError)
   })

   it('rejects engines without the required surface', () => {
      expect(() => resolveEngine([{ makeWASocket: () => {} }])).toThrowError(
         /No valid Baileys engine/
      )
   })
})

describe('createSession', () => {
   it('rejects unimplemented backends', async () => {
      await expect(
         createSession(resolveEngine([baileys]), { type: 'mongo', session: 'x' })
      ).rejects.toMatchObject({ code: 'NO_SESSION' })
   })
})
