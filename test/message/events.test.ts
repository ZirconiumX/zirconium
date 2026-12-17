import { EventEmitter } from 'node:events'
import { proto, type WAMessage, type WASocket } from 'baileys'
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

function textMessage(text = 'hi', remoteJid = '628123@s.whatsapp.net'): WAMessage {
   return {
      key: { remoteJid, fromMe: false, id: 'MSG1' },
      message: { conversation: text },
      pushName: 'Alice',
      messageTimestamp: 1_700_000_000
   }
}

describe('attachEvents', () => {
   it('emits message events for notify upserts', () => {
      const { ev, client } = setup()
      const received = vi.fn()
      client.on('message', received)
      ev.emit('messages.upsert', { messages: [textMessage()], type: 'notify' })
      expect(received).toHaveBeenCalledTimes(1)
      expect(received.mock.calls[0][0].text).toBe('hi')
   })

   it('ignores non-notify upserts', () => {
      const { ev, client } = setup()
      const received = vi.fn()
      client.on('message', received)
      ev.emit('messages.upsert', { messages: [textMessage()], type: 'append' })
      expect(received).not.toHaveBeenCalled()
   })

   it('routes status broadcasts to stories', () => {
      const { ev, client } = setup()
      const stories = vi.fn()
      const messages = vi.fn()
      client.on('stories', stories)
      client.on('message', messages)
      ev.emit('messages.upsert', {
         messages: [textMessage('story', 'status@broadcast')],
         type: 'notify'
      })
      expect(stories).toHaveBeenCalledTimes(1)
      expect(messages).not.toHaveBeenCalled()
   })

   it('emits message.delete on revokes', () => {
      const { ev, client } = setup()
      const deleted = vi.fn()
      client.on('message.delete', deleted)
      const revokedKey = { remoteJid: '628123@s.whatsapp.net', id: 'REVOKED', fromMe: false }
      ev.emit('messages.update', [
         {
            key: { remoteJid: '628123@s.whatsapp.net', id: 'MSG1', fromMe: false },
            update: {
               message: {
                  protocolMessage: {
                     type: proto.Message.ProtocolMessage.Type.REVOKE,
                     key: revokedKey
                  }
               }
            }
         }
      ])
      expect(deleted).toHaveBeenCalledWith(
         expect.objectContaining({ key: revokedKey, chat: '628123@s.whatsapp.net' })
      )
   })

   it('emits poll updates', () => {
      const { ev, client } = setup()
      const polled = vi.fn()
      client.on('poll', polled)
      const key = { remoteJid: '628123@s.whatsapp.net', id: 'POLL', fromMe: false }
      ev.emit('messages.update', [
         { key, update: { pollUpdates: [{ pollUpdateMessageKey: key }] } }
      ])
      expect(polled).toHaveBeenCalledWith(
         expect.objectContaining({ key, updates: [{ pollUpdateMessageKey: key }] })
      )
   })

   it('emits receipts', () => {
      const { ev, client } = setup()
      const received = vi.fn()
      client.on('message.receipt', received)
      const key = { remoteJid: '628123@s.whatsapp.net', id: 'MSG1', fromMe: true }
      ev.emit('message-receipt.update', [{ key, receipt: { userJid: '628123@s.whatsapp.net' } }])
      expect(received).toHaveBeenCalledWith(expect.objectContaining({ key }))
   })

   it('maps group participant actions', () => {
      const { ev, client } = setup()
      const added = vi.fn()
      client.on('group.add', added)
      ev.emit('group-participants.update', {
         id: '123@g.us',
         author: '628111@s.whatsapp.net',
         participants: [{ id: '628999@s.whatsapp.net', admin: null }],
         action: 'add'
      })
      expect(added).toHaveBeenCalledWith(
         expect.objectContaining({ chat: '123@g.us', author: '628111@s.whatsapp.net' })
      )
   })

   it('maps group join requests', () => {
      const { ev, client } = setup()
      const request = vi.fn()
      client.on('group.request', request)
      ev.emit('group.join-request', {
         id: '123@g.us',
         author: '628111@s.whatsapp.net',
         participant: '628999@s.whatsapp.net',
         action: 'approve',
         method: 'invite_link'
      })
      expect(request).toHaveBeenCalledWith(
         expect.objectContaining({ chat: '123@g.us', participant: '628999@s.whatsapp.net' })
      )
   })

   it('forwards calls, presence and lid mappings', () => {
      const { ev, client } = setup()
      const caller = vi.fn()
      const presence = vi.fn()
      const lid = vi.fn()
      client.on('caller', caller)
      client.on('presence.update', presence)
      client.on('lid-mapping', lid)

      ev.emit('call', [
         { id: 'CALL1', chatId: '628123@s.whatsapp.net', from: '628123@s.whatsapp.net' }
      ])
      ev.emit('presence.update', { id: '628123@s.whatsapp.net', presences: {} })
      ev.emit('lid-mapping.update', { pn: '628123@s.whatsapp.net', lid: '123@lid' })

      expect(caller).toHaveBeenCalledTimes(1)
      expect(presence).toHaveBeenCalledTimes(1)
      expect(lid).toHaveBeenCalledWith({ pn: '628123@s.whatsapp.net', lid: '123@lid' })
   })
})
