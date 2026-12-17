import { describe, expect, it, vi } from 'vitest'
import type { WAMessage, WAMessageKey, WASocket } from 'baileys'
import { proto } from 'baileys'
import { serializeMessage } from '../../src/message/serialize.js'

interface FakeSocket extends WASocket {
   sent: { jid: string, content: unknown, options: unknown }[]
}

function fakeSocket(): FakeSocket {
   const sent: FakeSocket['sent'] = []
   return {
      user: { id: '628111:1@s.whatsapp.net' },
      sent,
      sendMessage: vi.fn(async (jid: string, content: unknown, options: unknown) => {
         sent.push({ jid, content, options })
         return { key: { remoteJid: jid, id: 'SENT', fromMe: true } } as WAMessage
      }),
      downloadMediaMessage: vi.fn(async () => Buffer.from('media')),
      updateMediaMessage: vi.fn()
   } as unknown as FakeSocket
}

function message(content: proto.IMessage, key: Partial<WAMessageKey> = {}): WAMessage {
   return {
      key: {
         remoteJid: '628123@s.whatsapp.net',
         fromMe: false,
         id: 'MSG1',
         ...key
      },
      message: content,
      pushName: 'Alice',
      messageTimestamp: 1_700_000_000
   }
}

describe('serializeMessage', () => {
   it('serializes a plain text message', () => {
      const sock = fakeSocket()
      const m = serializeMessage(sock, message({ conversation: 'hello' }))
      expect(m).not.toBeNull()
      expect(m!.chat).toBe('628123@s.whatsapp.net')
      expect(m!.sender).toBe('628123@s.whatsapp.net')
      expect(m!.mtype).toBe('conversation')
      expect(m!.text).toBe('hello')
      expect(m!.body).toBe('hello')
      expect(m!.isGroup).toBe(false)
      expect(m!.isBot).toBe(false)
      expect(m!.quoted).toBeNull()
      expect(m!.pushName).toBe('Alice')
      expect(m!.messageTimestamp).toBe(1_700_000_000)
   })

   it('marks group messages and uses the participant as sender', () => {
      const m = serializeMessage(
         fakeSocket(),
         message(
            { conversation: 'hi' },
            { remoteJid: '12345@g.us', participant: '628999@s.whatsapp.net' }
         )
      )
      expect(m!.isGroup).toBe(true)
      expect(m!.sender).toBe('628999@s.whatsapp.net')
   })

   it('unwraps ephemeral containers', () => {
      const m = serializeMessage(
         fakeSocket(),
         message({ ephemeralMessage: { message: { conversation: 'ephemeral' } } })
      )
      expect(m!.text).toBe('ephemeral')
      expect(m!.mtype).toBe('conversation')
   })

   it('unwraps view once media and exposes media metadata', () => {
      const m = serializeMessage(
         fakeSocket(),
         message({
            viewOnceMessageV2: {
               message: {
                  imageMessage: {
                     caption: 'pic',
                     mimetype: 'image/jpeg',
                     fileLength: 1234
                  }
               }
            }
         })
      )
      expect(m!.mtype).toBe('imageMessage')
      expect(m!.media).toBe('image')
      expect(m!.isMedia).toBe(true)
      expect(m!.text).toBe('pic')
      expect(m!.mimetype).toBe('image/jpeg')
      expect(m!.fileLength).toBe(1234)
   })

   it('builds the quoted context', () => {
      const m = serializeMessage(
         fakeSocket(),
         message({
            extendedTextMessage: {
               text: '.menu',
               contextInfo: {
                  quotedMessage: { conversation: 'previous' },
                  stanzaId: 'QUOTED1',
                  participant: '628777@s.whatsapp.net'
               }
            }
         })
      )
      expect(m!.quoted).not.toBeNull()
      expect(m!.quoted!.id).toBe('QUOTED1')
      expect(m!.quoted!.sender).toBe('628777@s.whatsapp.net')
      expect(m!.quoted!.text).toBe('previous')
      expect(m!.quoted!.quoted).toBeNull()
   })

   it('returns null for empty and system messages', () => {
      expect(serializeMessage(fakeSocket(), message({}))).toBeNull()
      expect(
         serializeMessage(
            fakeSocket(),
            message({ protocolMessage: { type: proto.Message.ProtocolMessage.Type.REVOKE } })
         )
      ).toBeNull()
   })

   it('parses poll messages', () => {
      const m = serializeMessage(
         fakeSocket(),
         message({
            pollCreationMessageV3: {
               name: 'Pick one',
               options: [{ optionName: 'A' }, { optionName: 'B' }],
               selectableOptionsCount: 2
            }
         })
      )
      expect(m!.poll).toEqual({ name: 'Pick one', options: ['A', 'B'], multiselect: true })
   })

   it('uses button responses as the body', () => {
      const m = serializeMessage(
         fakeSocket(),
         message({ buttonsResponseMessage: { selectedButtonId: '.ping' } })
      )
      expect(m!.body).toBe('.ping')
   })

   it('replies quoting the original message', async () => {
      const sock = fakeSocket()
      const m = serializeMessage(sock, message({ conversation: 'hello' }))!
      await m.reply('pong')
      expect(sock.sendMessage).toHaveBeenCalledWith(
         m.chat,
         { text: 'pong' },
         expect.objectContaining({ quoted: expect.objectContaining({ key: m.key }) })
      )
   })

   it('reacts to the original message', async () => {
      const sock = fakeSocket()
      const m = serializeMessage(sock, message({ conversation: 'hello' }))!
      await m.react('🔥')
      expect(sock.sendMessage).toHaveBeenCalledWith(m.chat, {
         react: { text: '🔥', key: m.key }
      })
   })

   it('downloads media and rejects non-media messages', async () => {
      const sock = fakeSocket()
      const media = serializeMessage(sock, message({ imageMessage: { mimetype: 'image/jpeg' } }))!
      await expect(media.download()).resolves.toEqual(Buffer.from('media'))

      const text = serializeMessage(sock, message({ conversation: 'hello' }))!
      await expect(text.download()).rejects.toMatchObject({ code: 'UNSUPPORTED_MEDIA' })
   })
})
