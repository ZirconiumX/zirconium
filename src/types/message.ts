import type { WAMessage, WAMessageKey } from 'baileys'

export type MediaKind = 'image' | 'video' | 'audio' | 'document' | 'sticker'

export interface ReplyOptions {
   quoted?: WAMessage
   mentions?: string[]
   ephemeralExpiration?: number
}

/**
 * Normalized message context handed to plugins and events.
 */
export interface MessageContext {
   // identity
   key: WAMessageKey
   id: string
   chat: string
   sender: string
   fromMe: boolean
   isGroup: boolean
   isBot: boolean
   broadcast: boolean
   pushName: string
   messageTimestamp: number

   // content
   message: WAMessage
   /** Unwrapped message content. */
   msg: unknown
   mtype: string
   /** Caption or conversation text. */
   text: string
   /** Full text used for command parsing. */
   body: string
   mentionedJid: string[]
   quoted: MessageContext | null

   // media metadata (when relevant)
   isMedia?: boolean
   media?: MediaKind
   mimetype?: string
   fileLength?: number
   isAudio?: boolean
   ptt?: boolean
   isSticker?: boolean
   isAnimatedSticker?: boolean
   poll?: { name: string, options: string[], multiselect: boolean }

   // actions
   reply(text: string, options?: ReplyOptions): Promise<WAMessage | undefined>
   react(emoji: string): Promise<void>
   download(): Promise<Buffer>
}
