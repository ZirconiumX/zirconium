import type { WASocket } from 'baileys'
import { pino } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import type { Client } from '../../src/core/client.js'
import { Config } from '../../src/core/config.js'
import { serializeMessage } from '../../src/message/serialize.js'
import { executePlugins } from '../../src/plugins/executor.js'
import { PluginRegistry } from '../../src/plugins/registry.js'
import type { MessageContext } from '../../src/types/message.js'

function fakeClient(): Client {
   return {
      logger: pino({ level: 'silent' }),
      setting: {},
      context: {}
   } as unknown as Client
}

function makeMessage(
   body: string,
   options: { remoteJid?: string; participant?: string; fromMe?: boolean } = {}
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
         fromMe: options.fromMe ?? false,
         id: 'MSG',
         participant: options.participant
      },
      message: { conversation: body },
      pushName: 'Tester',
      messageTimestamp: 1
   })!
   return { m, sent }
}

describe('executePlugins edge cases', () => {
   it('runs non-command plugins for an unconfigured prefix', async () => {
      const registry = new PluginRegistry()
      const command = vi.fn()
      const nonCommand = vi.fn()
      registry.add({ usage: ['echo'], async: command })
      registry.add({ async: nonCommand })

      const { m } = makeMessage('@echo hello')
      await executePlugins(m, { client: fakeClient(), registry, prefixes: ['.'] })

      expect(command).not.toHaveBeenCalled()
      expect(nonCommand).toHaveBeenCalledTimes(1)
   })

   it('runs non-command plugins for an unknown command', async () => {
      const registry = new PluginRegistry()
      const command = vi.fn()
      const nonCommand = vi.fn()
      registry.add({ usage: ['known'], async: command })
      registry.add({ async: nonCommand })

      const { m } = makeMessage('.unknown')
      await executePlugins(m, { client: fakeClient(), registry, prefixes: ['.'] })

      expect(command).not.toHaveBeenCalled()
      expect(nonCommand).toHaveBeenCalledTimes(1)
   })

   it('runs bot plugins only for messages sent by the bot', async () => {
      const registry = new PluginRegistry()
      const botOnly = vi.fn()
      registry.add({ usage: ['bot'], bot: true, async: botOnly })

      await executePlugins(makeMessage('.bot', { fromMe: false }).m, {
         client: fakeClient(),
         registry
      })
      expect(botOnly).not.toHaveBeenCalled()

      await executePlugins(makeMessage('.bot', { fromMe: true }).m, {
         client: fakeClient(),
         registry
      })
      expect(botOnly).toHaveBeenCalledTimes(1)
   })

   it('skips private plugins in group chats', async () => {
      const registry = new PluginRegistry()
      const privateOnly = vi.fn()
      registry.add({ usage: ['p'], private: true, async: privateOnly })

      await executePlugins(
         makeMessage('.p', { remoteJid: '123@g.us', participant: '628111@s.whatsapp.net' }).m,
         { client: fakeClient(), registry }
      )

      expect(privateOnly).not.toHaveBeenCalled()
   })

   it('uses a custom isOwner check', async () => {
      const registry = new PluginRegistry()
      const ownerOnly = vi.fn()
      registry.add({ usage: ['o'], owner: true, async: ownerOnly })
      const isOwner = vi.fn(() => true)

      await executePlugins(makeMessage('.o').m, { client: fakeClient(), registry, isOwner })

      expect(isOwner).toHaveBeenCalledTimes(1)
      expect(ownerOnly).toHaveBeenCalledTimes(1)
   })

   it('accepts an owner list and non-jid senders', async () => {
      const registry = new PluginRegistry()
      const ownerOnly = vi.fn()
      registry.add({ usage: ['o'], owner: true, async: ownerOnly })

      await executePlugins(makeMessage('.o', { remoteJid: '628111:5' }).m, {
         client: fakeClient(),
         registry,
         owner: ['628999', '628111']
      })

      expect(ownerOnly).toHaveBeenCalledTimes(1)
   })

   it('falls back to the global owner config', async () => {
      const registry = new PluginRegistry()
      const ownerOnly = vi.fn()
      registry.add({ usage: ['o'], owner: true, async: ownerOnly })
      const previous = Config.owner
      Config.owner = '628111'

      try {
         await executePlugins(makeMessage('.o').m, { client: fakeClient(), registry })
      } finally {
         Config.owner = previous
      }

      expect(ownerOnly).toHaveBeenCalledTimes(1)
   })

   it('charges one limit for a boolean limit plugin', async () => {
      const registry = new PluginRegistry()
      const costly = vi.fn()
      registry.add({ usage: ['cost'], limit: true, async: costly })
      let balance = 1
      const limits = {
         get: () => balance,
         set: (_id: string, value: number) => {
            balance = value
         }
      }

      await executePlugins(makeMessage('.cost').m, { client: fakeClient(), registry, limits })

      expect(costly).toHaveBeenCalledTimes(1)
      expect(balance).toBe(0)
   })

   it('runs before, async and after hooks in order', async () => {
      const registry = new PluginRegistry()
      const order: string[] = []
      registry.add({
         usage: ['hook'],
         before: () => void order.push('before'),
         async: () => void order.push('async'),
         after: () => void order.push('after')
      })

      await executePlugins(makeMessage('.hook').m, { client: fakeClient(), registry })

      expect(order).toEqual(['before', 'async', 'after'])
   })

   it('runs a non-command plugin that only has a before hook', async () => {
      const registry = new PluginRegistry()
      const before = vi.fn()
      registry.add({ before })

      const { m } = makeMessage('plain text')
      await executePlugins(m, { client: fakeClient(), registry })

      expect(before).toHaveBeenCalledTimes(1)
      expect(before.mock.calls[0]![0]).toBe(m)
      expect(before.mock.calls[0]![1]).toMatchObject({
         prefix: '',
         command: null,
         args: [],
         text: 'plain text',
         body: 'plain text'
      })
   })
})
