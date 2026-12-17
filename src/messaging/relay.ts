import { generateWAMessageFromContent, type proto, type WAMessage, type WASocket } from 'baileys'
import { ZirconiumError } from '../core/errors.js'
import { type QuotedLike, quotedOf } from './quote.js'

type FromContentOptions = Parameters<typeof generateWAMessageFromContent>[2]

export interface RelayContentOptions {
   /** Mark the stanza as a group status post (jid must be a group). */
   groupStatus?: boolean
}

/**
 * Build a message from raw proto content and relay it through the socket.
 * Useful for message types that sendMessage does not support directly.
 */
export async function relayContent(
   sock: WASocket,
   chat: string,
   content: proto.IMessage,
   m?: QuotedLike,
   options: RelayContentOptions = {}
): Promise<WAMessage> {
   const quoted = quotedOf(m)
   const userJid = sock.user?.id
   if (!userJid) throw new ZirconiumError('Client is not connected yet.', 'NOT_CONNECTED')
   const generationOptions: FromContentOptions & { groupStatus?: boolean } = {
      userJid,
      ...(quoted ? { quoted } : {}),
      ...(options.groupStatus ? { groupStatus: true } : {})
   }
   const full = generateWAMessageFromContent(chat, content, generationOptions)
   if (!full.message) {
      throw new ZirconiumError('Failed to generate the outgoing message.', 'UNSUPPORTED_MEDIA')
   }
   await sock.relayMessage(chat, full.message, {
      ...(full.key.id ? { messageId: full.key.id } : {}),
      ...(options.groupStatus ? { groupStatus: true } : {})
   })
   return full
}
