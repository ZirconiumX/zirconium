import { describe, expect, it, vi } from 'vitest'
import type { WAMessage, WASocket } from 'baileys'
import { sendIAMessage } from '../../src/messaging/interactive/buttons.js'
import { sendCarousel } from '../../src/messaging/interactive/carousel.js'
import type { RawButton } from '../../src/messaging/interactive/shared.js'

const JID = '628123@s.whatsapp.net'

function fakeSocket() {
   const calls: { jid: string, content: any, options: any }[] = []
   const sock = {
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         calls.push({ jid, content, options })
         return { key: { remoteJid: jid, id: 'SENT', fromMe: true } } as WAMessage
      })
   }
   return { sock: sock as unknown as WASocket, calls }
}

function quickReply(index: number): RawButton {
   return { name: 'quick_reply', text: `Quick ${index}`, params: { id: `q${index}` } }
}

function ctaUrl(index: number): RawButton {
   return { name: 'cta_url', text: `CTA ${index}`, params: { url: `https://example.com/${index}` } }
}

describe('sendIAMessage button validation', () => {
   it('rejects a message mixing quick replies and call-to-action buttons', async () => {
      const { sock, calls } = fakeSocket()
      await expect(
         sendIAMessage(sock, JID, [quickReply(0), ctaUrl(0)])
      ).rejects.toMatchObject({
         code: 'INVALID_BUTTONS',
         message:
            'WhatsApp does not render a message that mixes quick replies and call-to-action buttons.'
      })
      expect(calls).toHaveLength(0)
   })

   it('rejects 11 quick replies but allows 10', async () => {
      const rejected = fakeSocket()
      const eleven = Array.from({ length: 11 }, (_, index) => quickReply(index))
      await expect(sendIAMessage(rejected.sock, JID, eleven)).rejects.toMatchObject({
         code: 'INVALID_BUTTONS'
      })
      expect(rejected.calls).toHaveLength(0)

      const allowed = fakeSocket()
      const ten = Array.from({ length: 10 }, (_, index) => quickReply(index))
      await expect(sendIAMessage(allowed.sock, JID, ten)).resolves.toBeDefined()
      expect(allowed.calls).toHaveLength(1)
      expect(allowed.calls[0].content.interactive.nativeFlow.buttons).toHaveLength(10)
   })

   it('counts the multiple selectable list as a quick reply', async () => {
      const { sock, calls } = fakeSocket()
      const ten = Array.from({ length: 10 }, (_, index) => quickReply(index))
      await expect(
         sendIAMessage(sock, JID, ten, undefined, { multiple: { name: 'Options' } })
      ).rejects.toMatchObject({ code: 'INVALID_BUTTONS' })
      expect(calls).toHaveLength(0)
   })

   it('rejects 4 call-to-action buttons but allows 3', async () => {
      const rejected = fakeSocket()
      const four = Array.from({ length: 4 }, (_, index) => ctaUrl(index))
      await expect(sendIAMessage(rejected.sock, JID, four)).rejects.toMatchObject({
         code: 'INVALID_BUTTONS'
      })
      expect(rejected.calls).toHaveLength(0)

      const allowed = fakeSocket()
      const three = Array.from({ length: 3 }, (_, index) => ctaUrl(index))
      await expect(sendIAMessage(allowed.sock, JID, three)).resolves.toBeDefined()
      expect(allowed.calls).toHaveLength(1)
      expect(allowed.calls[0].content.interactive.nativeFlow.buttons).toHaveLength(3)
   })

   it('still sends a message with 2 quick replies', async () => {
      const { sock, calls } = fakeSocket()
      await expect(sendIAMessage(sock, JID, [quickReply(0), quickReply(1)])).resolves.toBeDefined()
      expect(calls).toHaveLength(1)
      expect(calls[0].content.interactive.nativeFlow.buttons).toHaveLength(2)
   })
})

describe('sendCarousel validation', () => {
   it('rejects a card without an image or video header', async () => {
      const { sock, calls } = fakeSocket()
      await expect(
         sendCarousel(sock, JID, [{ text: 'Title only', body: { text: 'Body' } }])
      ).rejects.toMatchObject({
         code: 'INVALID_BUTTONS',
         message: 'WhatsApp requires every carousel card to have an image or video header.'
      })
      expect(calls).toHaveLength(0)
   })
})
