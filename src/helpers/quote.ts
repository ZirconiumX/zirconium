import type { WAMessage } from 'baileys'
import type { MessageContext } from '../types/message.js'

export type QuotedLike = WAMessage | MessageContext

/**
 * Resolve a WAMessage or a MessageContext into a WAMessage usable as quote.
 */
export function quotedOf(value?: QuotedLike): WAMessage | undefined {
   if (!value) return undefined
   return 'mtype' in value ? value.message : value
}
