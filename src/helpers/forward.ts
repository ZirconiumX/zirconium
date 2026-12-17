import type { WAMessage, WASocket } from 'baileys'
import { ZirconiumError } from '../core/errors.js'
import { quotedOf, type QuotedLike } from './quote.js'

/**
 * Forward a message to another chat.
 * `force` re-uploads media instead of reusing the original file.
 */
export function copyNForward(
   sock: WASocket,
   chat: string,
   m: QuotedLike,
   forceForward = false
): Promise<WAMessage | undefined> {
   const message = quotedOf(m)
   if (!message) {
      throw new ZirconiumError('Nothing to forward.', 'UNSUPPORTED_MEDIA')
   }
   return sock.sendMessage(chat, { forward: message, force: forceForward })
}
