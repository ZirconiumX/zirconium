import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { WASocket } from 'baileys'
import { pino } from 'pino'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Client } from '../../src/core/client.js'
import { Config } from '../../src/core/config.js'
import { serializeMessage } from '../../src/message/serialize.js'
import { executePlugins } from '../../src/plugins/executor.js'
import { loadPlugins, pluginUrl } from '../../src/plugins/loader.js'
import { PluginRegistry } from '../../src/plugins/registry.js'
import type { MessageContext } from '../../src/types/message.js'

let directory: string

beforeEach(async () => {
   directory = await mkdtemp(join(tmpdir(), 'zirconium-plugins-'))
})

afterEach(async () => {
   await rm(directory, { recursive: true, force: true })
})

function fakeClient(): Client {
   return {
      logger: pino({ level: 'silent' }),
      setting: {},
      context: {}
   } as unknown as Client
}

function makeMessage(
   body: string,
   options: { remoteJid?: string; participant?: string } = {}
): { m: MessageContext; sent: { jid: string; content: unknown; options: unknown }[] } {
   const sent: { jid: string; content: unknown; options: unknown }[] = []
   const sock = {
      user: { id: '628111:1@s.whatsapp.net' },
      sendMessage: vi.fn(async (jid: string, content: unknown, opts: unknown) => {
         sent.push({ jid, content, options: opts })
      }),
      downloadMediaMessage: vi.fn(),
      updateMediaMessage: vi.fn()
   }
   const m = serializeMessage(sock as unknown as WASocket, {
      key: {
         remoteJid: options.remoteJid ?? '628111@s.whatsapp.net',
         fromMe: false,
         id: 'MSG',
         participant: options.participant
      },
      message: { conversation: body },
      pushName: 'Tester',
      messageTimestamp: 1
   })!
   return { m, sent }
}

describe('loadPlugins', () => {
   it('loads command and non-command plugins from nested folders', async () => {
      await writeFile(
         join(directory, 'hello.js'),
         `export const run = {
            usage: ['hello', 'hi'],
            category: 'example',
            async: async () => {}
         }`
      )
      await writeFile(
         join(directory, 'multi.mjs'),
         `export const run = [{
            usage: ['ping'],
            category: 'example',
            async: async () => {}
         }, {
            async: async () => {}
         }]`
      )
      const registry = new PluginRegistry()
      const loaded = await loadPlugins(registry, { directory })
      expect(loaded).toHaveLength(2)
      expect(registry.has('hello')).toBe(true)
      expect(registry.has('hi')).toBe(true)
      expect(registry.has('ping')).toBe(true)
      expect(registry.nonCommand).toHaveLength(1)
      expect(registry.size).toBe(3)
      expect(registry.categories.get('example')).toHaveLength(2)
   })

   it('adds a cache busting timestamp in debug mode', async () => {
      const file = join(directory, 'reload.js')
      expect(pluginUrl(file)).toMatch(/^file:\/\/.*reload\.js$/)
      const first = pluginUrl(file, true)
      await new Promise((resolve) => setTimeout(resolve, 5))
      const second = pluginUrl(file, true)
      expect(first).toMatch(/\?t=\d+$/)
      expect(first).not.toBe(second)
   })

   it('ignores a missing directory', async () => {
      const registry = new PluginRegistry()
      const loaded = await loadPlugins(registry, { directory: join(directory, 'nope') })
      expect(loaded).toEqual([])
      expect(registry.size).toBe(0)
   })
})

describe('executePlugins', () => {
   it('parses prefix, command, args and text', async () => {
      const registry = new PluginRegistry()
      const calls: unknown[] = []
      registry.add({
         usage: ['echo'],
         async: (_m, ctx) => {
            calls.push({ command: ctx.command, prefix: ctx.prefix, args: ctx.args, text: ctx.text })
         }
      })
      const { m } = makeMessage('.echo hello world')
      await executePlugins(m, { client: fakeClient(), registry })
      expect(calls).toEqual([
         { command: 'echo', prefix: '.', args: ['hello', 'world'], text: 'hello world' }
      ])
   })

   it('runs non-command plugins and stops when one returns false', async () => {
      const registry = new PluginRegistry()
      const order: number[] = []
      registry.add({ async: () => void order.push(1) })
      registry.add({
         async: () => {
            order.push(2)
            return false
         }
      })
      registry.add({ async: () => void order.push(3) })
      const { m } = makeMessage('hello')
      await executePlugins(m, { client: fakeClient(), registry })
      expect(order).toEqual([1, 2])
   })

   it('respects group and private guards', async () => {
      const registry = new PluginRegistry()
      const groupOnly = vi.fn()
      const privateOnly = vi.fn()
      registry.add({ usage: ['g'], group: true, async: groupOnly })
      registry.add({ usage: ['p'], private: true, async: privateOnly })

      await executePlugins(makeMessage('.g').m, { client: fakeClient(), registry })
      await executePlugins(makeMessage('.p').m, { client: fakeClient(), registry })
      expect(groupOnly).not.toHaveBeenCalled()
      expect(privateOnly).toHaveBeenCalledTimes(1)

      const group = makeMessage('.g', {
         remoteJid: '123@g.us',
         participant: '628111@s.whatsapp.net'
      })
      await executePlugins(group.m, { client: fakeClient(), registry })
      expect(groupOnly).toHaveBeenCalledTimes(1)
   })

   it('checks the owner', async () => {
      const registry = new PluginRegistry()
      const ownerOnly = vi.fn()
      registry.add({ usage: ['o'], owner: true, async: ownerOnly })

      await executePlugins(makeMessage('.o', { remoteJid: '628999@s.whatsapp.net' }).m, {
         client: fakeClient(),
         registry,
         owner: '628111'
      })
      expect(ownerOnly).not.toHaveBeenCalled()

      await executePlugins(makeMessage('.o').m, {
         client: fakeClient(),
         registry,
         owner: '628111'
      })
      expect(ownerOnly).toHaveBeenCalledTimes(1)
   })

   it('applies cooldowns per sender', async () => {
      const registry = new PluginRegistry()
      const limited = vi.fn()
      registry.add({ usage: ['cd'], cooldown: 60, async: limited })

      await executePlugins(makeMessage('.cd').m, { client: fakeClient(), registry })
      await executePlugins(makeMessage('.cd').m, { client: fakeClient(), registry })
      expect(limited).toHaveBeenCalledTimes(1)
   })

   it('consumes limits when a store is provided', async () => {
      const registry = new PluginRegistry()
      const costly = vi.fn()
      registry.add({ usage: ['cost'], limit: 2, async: costly })
      let balance = 1
      const limits = {
         get: () => balance,
         set: (_id: string, value: number) => {
            balance = value
         }
      }

      await executePlugins(makeMessage('.cost').m, { client: fakeClient(), registry, limits })
      expect(costly).not.toHaveBeenCalled()
      expect(balance).toBe(1)

      registry.clear()
      balance = 5
      registry.add({ usage: ['cost'], limit: 2, async: costly })
      await executePlugins(makeMessage('.cost').m, { client: fakeClient(), registry, limits })
      expect(costly).toHaveBeenCalledTimes(1)
      expect(balance).toBe(3)
   })

   it('reports plugin errors in the chat by default', async () => {
      const registry = new PluginRegistry()
      registry.add({
         usage: ['boom'],
         async: () => {
            throw new Error('boom')
         }
      })
      const { m, sent } = makeMessage('.boom')
      await executePlugins(m, { client: fakeClient(), registry })
      expect(sent).toHaveLength(1)
      expect(sent[0]!.content).toEqual({ text: Config.error })
   })

   it('keeps errors out of the chat when error is false', async () => {
      const registry = new PluginRegistry()
      registry.add({
         usage: ['boom'],
         error: false,
         async: () => {
            throw new Error('boom')
         }
      })
      const { m, sent } = makeMessage('.boom')
      await executePlugins(m, { client: fakeClient(), registry })
      expect(sent).toHaveLength(0)
   })
})
