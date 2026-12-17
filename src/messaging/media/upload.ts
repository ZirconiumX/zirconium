import { fileTypeFromBuffer } from 'file-type'
import type { WAMessage, WASocket } from 'baileys'
import { ZirconiumError } from '../../core/errors.js'
import { getBuffer } from '../../core/utils.js'
import { quotedOf, type QuotedLike } from '../quote.js'
import { toVoiceNote } from './ffmpeg.js'

export interface SendFileOptions {
   /** Force the file to be sent as a document. */
   document?: boolean
   /** Send audio as a voice note (converted to OGG/Opus). */
   ptt?: boolean
   seconds?: number
   mimetype?: string
   gifPlayback?: boolean
   viewOnce?: boolean
   /** Reserved: attached audio cover is not implemented yet. */
   APIC?: Buffer
   /** Reserved: not implemented yet. */
   thumbnail?: string | Buffer
   /** Reserved: live photo is not implemented yet. */
   photo_live?: boolean
}

/**
 * Send a file: detects image, video, audio or falls back to a document.
 * Source can be a path, URL or Buffer.
 */
export async function sendFile(
   sock: WASocket,
   chat: string,
   source: string | Buffer,
   filename: string,
   caption: string,
   m?: QuotedLike,
   options: SendFileOptions = {}
): Promise<WAMessage | undefined> {
   const buffer = await getBuffer(source)
   const detected = await fileTypeFromBuffer(buffer)
   const mimetype = options.mimetype ?? detected?.mime ?? 'application/octet-stream'
   const name = filename || `file.${detected?.ext ?? 'bin'}`
   const quoted = quotedOf(m)
   const sendOptions = quoted ? { quoted } : {}
   const viewOnce = options.viewOnce ? { viewOnce: true } : {}

   if (!options.document && mimetype.startsWith('image/')) {
      return sock.sendMessage(chat, { image: buffer, caption, ...viewOnce }, sendOptions)
   }
   if (!options.document && mimetype.startsWith('video/')) {
      return sock.sendMessage(
         chat,
         {
            video: buffer,
            caption,
            gifPlayback: options.gifPlayback,
            seconds: options.seconds,
            ...viewOnce
         },
         sendOptions
      )
   }
   if (!options.document && (mimetype.startsWith('audio/') || options.ptt)) {
      if (options.ptt) {
         const audio = await toVoiceNote(buffer)
         return sock.sendMessage(
            chat,
            {
               audio,
               ptt: true,
               mimetype: 'audio/ogg; codecs=opus',
               seconds: options.seconds,
               ...viewOnce
            },
            sendOptions
         )
      }
      return sock.sendMessage(
         chat,
         { audio: buffer, ptt: false, mimetype, seconds: options.seconds, ...viewOnce },
         sendOptions
      )
   }
   return sock.sendMessage(
      chat,
      { document: buffer, mimetype, fileName: name, caption, ...viewOnce },
      sendOptions
   )
}

export interface AlbumItem {
   url: string | Buffer
   caption?: string
   type?: 'image' | 'video'
}

/**
 * Send an album of images and/or videos. Each item's kind defaults to its detected
 * mime type (video for `video/*`, image otherwise) and can be overridden with `type`.
 */
export async function sendAlbumMessage(
   sock: WASocket,
   chat: string,
   items: AlbumItem[],
   m?: QuotedLike
): Promise<WAMessage | undefined> {
   const quoted = quotedOf(m)
   const sendOptions = quoted ? { quoted } : {}
   const resolved = await Promise.all(
      items.map(async item => {
         const buffer = await getBuffer(item.url)
         const detected = await fileTypeFromBuffer(buffer)
         const type = item.type ?? (detected?.mime.startsWith('video/') ? 'video' : 'image')
         return { buffer, caption: item.caption, type }
      })
   )
   const expectedImageCount = resolved.filter(item => item.type === 'image').length
   const expectedVideoCount = resolved.filter(item => item.type === 'video').length
   const album = await sock.sendMessage(
      chat,
      { album: { expectedImageCount, expectedVideoCount } },
      sendOptions
   )
   if (!album) return undefined

   for (const item of resolved) {
      const association = { type: 'MEDIA_ALBUM' as const, parent: album }
      const caption = item.caption !== undefined ? { caption: item.caption } : {}
      await sock.sendMessage(
         chat,
         item.type === 'video'
            ? { video: item.buffer, ...caption, association }
            : { image: item.buffer, ...caption, association }
      )
   }
   return album
}

/**
 * Send a video note (PTV). WhatsApp limits these to 10 seconds.
 */
export async function sendPtv(
   sock: WASocket,
   chat: string,
   source: string | Buffer,
   m?: QuotedLike
): Promise<WAMessage | undefined> {
   const buffer = await getBuffer(source)
   const detected = await fileTypeFromBuffer(buffer)
   if (!detected?.mime.startsWith('video/')) {
      throw new ZirconiumError('PTV requires a video file.', 'UNSUPPORTED_MEDIA')
   }
   const quoted = quotedOf(m)
   return sock.sendMessage(chat, { video: buffer, ptv: true }, quoted ? { quoted } : {})
}
