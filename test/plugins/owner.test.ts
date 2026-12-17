import { describe, expect, it } from 'vitest'
import { isOwner } from '../../src/plugins/executor.js'
import type { MessageContext } from '../../src/types/message.js'

function message(sender: string, key: Record<string, string> = {}): MessageContext {
   return { sender, key: { remoteJid: sender, ...key } } as unknown as MessageContext
}

describe('isOwner', () => {
   it('matches a plain PN sender', () => {
      expect(isOwner(message('628111@s.whatsapp.net'), '628111')).toBe(true)
   })

   it('ignores the device suffix', () => {
      expect(isOwner(message('628111:3@s.whatsapp.net'), '628111')).toBe(true)
   })

   it('matches a LID sender through participantAlt', () => {
      const m = message('999@lid', { participantAlt: '628111@s.whatsapp.net' })
      expect(isOwner(m, '628111')).toBe(true)
   })

   it('does not match a LID sender without an alt JID', () => {
      expect(isOwner(message('999@lid'), '628111')).toBe(false)
   })

   it('does not match a different number', () => {
      expect(isOwner(message('628222@s.whatsapp.net'), '628111')).toBe(false)
   })
})
