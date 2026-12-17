import { fileTypeFromBuffer } from 'file-type'
import { proto, type WAMessage, type WASocket } from 'baileys'
import { ZirconiumError } from '../core/errors.js'
import { getBuffer } from '../core/utils.js'
import { relayContent } from './relay.js'
export interface GroupStatusContent {
   text?: string
   /** Media post (image, video or audio). */
   media?: string | Buffer
   caption?: string
   /** Text background color, e.g. "#FF0000". */
   background?: string
   /** Text color, e.g. "#222222". */
   color?: string
   /** Font type sent by WhatsApp Web for text statuses (default 6, bold sans). */
   font?: number
}

export interface GroupStatusOptions {
   /** Close friends audience: renders the status as a named list. */
   private?: { name: string, emoji?: string }
}

/**
 * Convert "#RRGGBB" or "#AARRGGBB" into the ARGB integer WhatsApp expects.
 */
function hexToArgb(hex: string): number {
   const value = hex.replace('#', '')
   const rgb = parseInt(value.length === 8 ? value.slice(2) : value, 16)
   const alpha = value.length === 8 ? parseInt(value.slice(0, 2), 16) : 0xff
   return (((alpha & 0xff) << 24) | (rgb & 0xffffff)) >>> 0
}

type GroupStatusSendOptions = Parameters<WASocket['sendMessage']>[2] & { groupStatus: boolean }

function isWAMessage(value: GroupStatusContent | WAMessage): value is WAMessage {
   return 'key' in value && 'message' in value
}

function audienceContext(options: GroupStatusOptions): proto.IContextInfo | undefined {
   if (!options.private) return undefined
   return {
      statusAudienceMetadata: {
         audienceType: proto.ContextInfo.StatusAudienceMetadata.AudienceType.CLOSE_FRIENDS,
         listName: options.private.name,
         ...(options.private.emoji ? { listEmoji: options.private.emoji } : {})
      }
   }
}

/**
 * Post a group status (text with optional colors, media, or a forwarded message).
 * The `private` option adds a close friends audience to text and media posts.
 */
export async function groupStatus(
   sock: WASocket,
   chat: string,
   content: GroupStatusContent | WAMessage,
   options: GroupStatusOptions = {}
): Promise<WAMessage | undefined> {
   const sendOptions = { groupStatus: true } as GroupStatusSendOptions
   const contextInfo = audienceContext(options)

   if (isWAMessage(content)) {
      return sock.sendMessage(chat, { forward: content }, sendOptions)
   }

   if (content.media) {
      const buffer = await getBuffer(content.media)
      const mime = (await fileTypeFromBuffer(buffer))?.mime ?? ''
      if (mime.startsWith('image/')) {
         return sock.sendMessage(
            chat,
            { image: buffer, caption: content.caption, ...(contextInfo ? { contextInfo } : {}) },
            sendOptions
         )
      }
      if (mime.startsWith('video/')) {
         return sock.sendMessage(
            chat,
            { video: buffer, caption: content.caption, ...(contextInfo ? { contextInfo } : {}) },
            sendOptions
         )
      }
      if (mime.startsWith('audio/')) {
         return sock.sendMessage(
            chat,
            { audio: buffer, ptt: true, ...(contextInfo ? { contextInfo } : {}) },
            sendOptions
         )
      }
      throw new ZirconiumError(
         'Group status media must be an image, video or audio file.',
         'UNSUPPORTED_MEDIA'
      )
   }

   return relayContent(
      sock,
      chat,
      {
         extendedTextMessage: {
            text: content.text ?? '',
            ...(content.background ? { backgroundArgb: hexToArgb(content.background) } : {}),
            ...(content.color ? { textArgb: hexToArgb(content.color) } : {}),
            ...(content.font !== undefined ? { font: content.font } : {}),
            ...(contextInfo ? { contextInfo } : {})
         }
      },
      undefined,
      { groupStatus: true }
   )
}
