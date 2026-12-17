import { EventEmitter } from 'node:events'
import { proto, type WASocket } from 'baileys'
import { pino } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import type { Client } from '../../src/core/client.js'
import { attachEvents } from '../../src/message/events.js'
import type { ConnectionOpts } from '../../src/types/options.js'

function setup() {
   const ev = new EventEmitter()
   const client = Object.assign(new EventEmitter(), {
      sock: {
         ev,
         user: { id: '628111:1@s.whatsapp.net' },
         sendMessage: vi.fn()
      } as unknown as WASocket,
      options: {} as ConnectionOpts,
      logger: pino({ level: 'silent' })
   })
   attachEvents(client as unknown as Client)
   return { ev, client }
}

describe('attachEvents edge cases', () => {
   it('emits message.delete for a revoke stub update', () => {
      const { ev, client } = setup()
      const deleted = vi.fn()
      client.on('message.delete', deleted)
      const key = { remoteJid: '628123@s.whatsapp.net', id: 'REVOKED', fromMe: true }

      ev.emit('messages.update', [
         {
            key,
            update: { messageStubType: proto.WebMessageInfo.StubType.REVOKE }
         }
      ])

      expect(deleted).toHaveBeenCalledTimes(1)
      expect(deleted).toHaveBeenCalledWith({
         key,
         chat: '628123@s.whatsapp.net',
         sender: '628123@s.whatsapp.net',
         fromMe: true,
         isGroup: false
      })
   })

   it('does nothing when the client has no socket', () => {
      const client = Object.assign(new EventEmitter(), {
         options: {} as ConnectionOpts,
         logger: pino({ level: 'silent' })
      })
      expect(() => attachEvents(client as unknown as Client)).not.toThrow()
   })

   it('falls back to the outer key when a revoke has no protocol key', () => {
      const { ev, client } = setup()
      const deleted = vi.fn()
      client.on('message.delete', deleted)
      const key = { remoteJid: '628123@s.whatsapp.net', id: 'MSG', fromMe: false }

      ev.emit('messages.update', [
         {
            key,
            update: {
               message: { protocolMessage: { type: proto.Message.ProtocolMessage.Type.REVOKE } }
            }
         }
      ])

      expect(deleted).toHaveBeenCalledWith(expect.objectContaining({ key }))
   })

   it('handles delete and poll keys without a remote jid', () => {
      const { ev, client } = setup()
      const deleted = vi.fn()
      const polled = vi.fn()
      client.on('message.delete', deleted)
      client.on('poll', polled)
      const stubKey = { id: 'STUB' }
      const pollKey = { id: 'POLL' }
      const updates = [{ pollUpdateMessageKey: pollKey }]

      ev.emit('messages.update', [
         { key: stubKey, update: { messageStubType: proto.WebMessageInfo.StubType.REVOKE } }
      ])
      expect(deleted).toHaveBeenCalledWith({
         key: stubKey,
         chat: '',
         sender: '',
         fromMe: false,
         isGroup: false
      })

      ev.emit('messages.update', [{ key: pollKey, update: { pollUpdates: updates } }])
      expect(polled).toHaveBeenCalledWith({
         key: pollKey,
         chat: '',
         sender: '',
         updates
      })
   })

   it('emits poll updates with participant senders', () => {
      const { ev, client } = setup()
      const polled = vi.fn()
      client.on('poll', polled)
      const key = {
         remoteJid: '123@g.us',
         participant: '628999@s.whatsapp.net',
         id: 'POLL',
         fromMe: false
      }
      const updates = [{ pollUpdateMessageKey: key, vote: { selectedOptions: [0] } }]

      ev.emit('messages.update', [{ key, update: { pollUpdates: updates } }])

      expect(polled).toHaveBeenCalledWith({
         key,
         chat: '123@g.us',
         sender: '628999@s.whatsapp.net',
         updates
      })
   })

   it('skips upserts whose message serializes to null', () => {
      const { ev, client } = setup()
      const message = vi.fn()
      const stories = vi.fn()
      client.on('message', message)
      client.on('stories', stories)

      ev.emit('messages.upsert', {
         messages: [
            {
               key: { remoteJid: '628123@s.whatsapp.net', fromMe: false, id: 'PROTOCOL' },
               message: {
                  protocolMessage: { type: proto.Message.ProtocolMessage.Type.REVOKE }
               },
               messageTimestamp: 1_700_000_000
            }
         ],
         type: 'notify'
      })

      expect(message).not.toHaveBeenCalled()
      expect(stories).not.toHaveBeenCalled()
   })

   it('ignores unknown group participant actions', () => {
      const { ev, client } = setup()
      const handlers = {
         added: vi.fn(),
         removed: vi.fn(),
         promoted: vi.fn(),
         demoted: vi.fn()
      }
      client.on('group.add', handlers.added)
      client.on('group.remove', handlers.removed)
      client.on('group.promote', handlers.promoted)
      client.on('group.demote', handlers.demoted)

      ev.emit('group-participants.update', {
         id: '123@g.us',
         author: '628111@s.whatsapp.net',
         participants: [{ id: '628999@s.whatsapp.net', admin: null }],
         action: 'modify'
      })

      expect(handlers.added).not.toHaveBeenCalled()
      expect(handlers.removed).not.toHaveBeenCalled()
      expect(handlers.promoted).not.toHaveBeenCalled()
      expect(handlers.demoted).not.toHaveBeenCalled()
   })
})
