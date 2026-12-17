import { fileTypeFromBuffer } from 'file-type'
import type { WAMessage, WASocket } from 'baileys'
import { getBuffer } from '../core/utils.js'
import { addStickerMetadata, toSticker } from './media/index.js'
import { quotedOf, type QuotedLike } from './quote.js'

export interface SendStickerOptions {
   packname?: string
   author?: string
   /** Reserved for a later phase (currently ignored). */
   meta?: boolean
   /** Reserved for a later phase (currently ignored). */
   lock?: boolean
   /** Reserved for a later phase (currently ignored). */
   premium?: boolean
   /**
    * Sound to play with the sticker (Ogg Opus or MP4/M4A). WhatsApp limits it to
    * 1 MB and 30 seconds, and channels, statuses and bots reject it.
    */
   sound?: string | Buffer
}

/**
 * Send an image, gif or video as a WhatsApp sticker.
 */
export async function sendSticker(
   sock: WASocket,
   chat: string,
   source: string | Buffer,
   m?: QuotedLike,
   options: SendStickerOptions = {}
): Promise<WAMessage | undefined> {
   const buffer = await getBuffer(source)
   const detected = await fileTypeFromBuffer(buffer)
   const mimetype = detected?.mime ?? ''
   const animated = mimetype === 'image/gif' || mimetype.startsWith('video/')
   const webp = mimetype === 'image/webp' ? buffer : await toSticker(buffer, animated)
   const sticker = addStickerMetadata(webp, {
      'sticker-pack-name': options.packname ?? '',
      'sticker-pack-publisher': options.author ?? ''
   })
   const sound = options.sound === undefined ? undefined : await getBuffer(options.sound)
   const quoted = quotedOf(m)
   return sock.sendMessage(
      chat,
      sound === undefined ? { sticker } : { sticker, sound },
      quoted ? { quoted } : {}
   )
}
