import type { WAMessage, WASocket } from 'baileys'
import { type QuotedLike, quotedOf } from './quote.js'

export interface ContactInfo {
   name: string
   number: string
   about?: string
}

export interface OrgInfo {
   org?: string
   website?: string
   email?: string
}

function vcard(contact: ContactInfo, org?: OrgInfo): string {
   const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${contact.name}`,
      `TEL;type=CELL;type=VOICE;waid=${contact.number}:+${contact.number}`
   ]
   if (contact.about) lines.push(`NOTE:${contact.about}`)
   if (org?.org) lines.push(`ORG:${org.org}`)
   if (org?.website) lines.push(`URL:${org.website}`)
   if (org?.email) lines.push(`EMAIL:${org.email}`)
   lines.push('END:VCARD')
   return lines.join('\n')
}

/**
 * Send one or more contact cards.
 */
export function sendContact(
   sock: WASocket,
   chat: string,
   contacts: ContactInfo[],
   m?: QuotedLike,
   org?: OrgInfo
): Promise<WAMessage | undefined> {
   const quoted = quotedOf(m)
   const single = contacts[0]
   const name = single?.name
   if (contacts.length === 1 && single) {
      return sock.sendMessage(
         chat,
         {
            contacts: {
               displayName: name,
               contacts: [{ displayName: name, vcard: vcard(single, org) }]
            }
         },
         quoted ? { quoted } : {}
      )
   }
   return sock.sendMessage(
      chat,
      {
         contacts: {
            displayName: contacts.map((contact) => contact.name).join(', '),
            contacts: contacts.map((contact) => ({
               displayName: contact.name,
               vcard: vcard(contact, org)
            }))
         }
      },
      quoted ? { quoted } : {}
   )
}
