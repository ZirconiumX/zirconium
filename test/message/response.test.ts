import { describe, expect, it, vi } from 'vitest'
import type { WAMessage, WAMessageKey, WASocket } from 'baileys'
import { proto } from 'baileys'
import { serializeMessage } from '../../src/message/serialize.js'

function fakeSocket(): WASocket {
   return {
      user: { id: '628111:1@s.whatsapp.net' },
      sendMessage: vi.fn(),
      downloadMediaMessage: vi.fn(),
      updateMediaMessage: vi.fn()
   } as unknown as WASocket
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

describe('interactive responses', () => {
   it('uses the selected button id as the body', () => {
      const m = serializeMessage(
         fakeSocket(),
         message({ buttonsResponseMessage: { selectedButtonId: 'button-1' } })
      )
      expect(m!.body).toBe('button-1')
   })

   it('uses the selected list row id as the body', () => {
      const m = serializeMessage(
         fakeSocket(),
         message({ listResponseMessage: { singleSelectReply: { selectedRowId: 'row-1' } } })
      )
      expect(m!.body).toBe('row-1')
   })

   it('uses the selected template button id as the body', () => {
      const m = serializeMessage(
         fakeSocket(),
         message({ templateButtonReplyMessage: { selectedId: 'template-1' } })
      )
      expect(m!.body).toBe('template-1')
   })

   it('falls back to the interactive response text when it has no id', () => {
      const m = serializeMessage(
         fakeSocket(),
         message({ buttonsResponseMessage: { selectedDisplayText: 'Button label' } })
      )
      expect(m!.body).toBe('Button label')
   })

   it('leaves ordinary text messages unchanged', () => {
      const m = serializeMessage(fakeSocket(), message({ conversation: 'hello' }))
      expect(m!.text).toBe('hello')
      expect(m!.body).toBe('hello')
   })
})
