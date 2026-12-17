import { open } from 'node:fs/promises'
import type { AnyMessageContent, WAMessage, WASocket } from 'baileys'
import { fileTypeFromBuffer } from 'file-type'
import { ZirconiumError } from '../../core/errors.js'
import { getBuffer, isUrl, mimeOf } from '../../core/utils.js'
import { type QuotedLike, quotedOf } from '../quote.js'
import { toJpeg, toVoiceNote, withAudioCover } from './ffmpeg.js'

export interface SendFileOptions {
   /** Force the file to be sent as a document. */
   document?: boolean
   /** Send audio as a voice note (converted to OGG/Opus). */
   ptt?: boolean
   seconds?: number
   mimetype?: string
   gifPlayback?: boolean
   viewOnce?: boolean
   /** Cover art for audio files (mp3/m4a). Ignored for OGG/Opus voice notes. */
   APIC?: string | Buffer
   /** Thumbnail for image, video and document sends (path, URL or Buffer). Converted to JPEG when needed. */
   thumbnail?: string | Buffer
   /** Best effort: send a video as a live photo (a still frame plus the motion video). Requires a video source. */
   photo_live?: boolean
   /**
    * Stream path and URL sources through Baileys instead of buffering them.
    * Buffer sources and conversions (ptt, APIC, photo_live, thumbnail) still buffer.
    */
   stream?: boolean
}

async function thumbnailToJpeg(source: string | Buffer): Promise<Buffer> {
   const buffer = await getBuffer(source)
   const mime = await mimeOf(buffer)
   return mime === 'image/jpeg' ? buffer : toJpeg(buffer)
}

const SNIFF_LENGTH = 4096

/** Read at most `length` bytes from a response body, then cancel the rest. */
async function readHead(response: Response, length = SNIFF_LENGTH): Promise<Buffer> {
   if (!response.body) return Buffer.alloc(0)
   const reader = response.body.getReader()
   const chunks: Uint8Array[] = []
   let total = 0
   try {
      while (total < length) {
         const { done, value } = await reader.read()
         if (done || !value) break
         const chunk = value.subarray(0, length - total)
         chunks.push(chunk)
         total += chunk.length
         if (chunk.length < value.length) break
      }
   } finally {
      await reader.cancel().catch(() => {})
   }
   return Buffer.concat(chunks)
}

function contentTypeOf(response: Response): string | undefined {
   return response.headers.get('content-type')?.split(';')[0]?.trim() || undefined
}

/**
 * Detect the MIME type from the first bytes of a source without downloading or
 * reading the whole thing: URLs are fetched with a range request and local
 * paths are read through a file handle.
 */
async function sniffMime(source: string | Buffer): Promise<string | undefined> {
   if (Buffer.isBuffer(source)) return (await fileTypeFromBuffer(source))?.mime
   if (isUrl(source)) {
      try {
         const response = await fetch(source, { headers: { Range: `bytes=0-${SNIFF_LENGTH - 1}` } })
         if (!response.ok) throw new Error(`Failed to fetch ${source}: ${response.status}`)
         const head = await readHead(response)
         return (await fileTypeFromBuffer(head))?.mime ?? contentTypeOf(response)
      } catch {
         const response = await fetch(source)
         const type = contentTypeOf(response)
         if (response.body) await response.body.cancel().catch(() => {})
         return type
      }
   }
   const handle = await open(source, 'r')
   try {
      const buffer = Buffer.alloc(SNIFF_LENGTH)
      const { bytesRead } = await handle.read(buffer, 0, SNIFF_LENGTH, 0)
      return (await fileTypeFromBuffer(buffer.subarray(0, bytesRead)))?.mime
   } finally {
      await handle.close()
   }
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
   const quoted = quotedOf(m)
   const sendOptions = quoted ? { quoted } : {}
   const viewOnce = options.viewOnce ? { viewOnce: true } : {}

   if (
      options.stream === true &&
      typeof source === 'string' &&
      !options.ptt &&
      !options.APIC &&
      !options.photo_live &&
      !options.thumbnail
   ) {
      const mimetype = options.mimetype ?? (await sniffMime(source)) ?? 'application/octet-stream'
      const name = filename || 'file.bin'
      const media = { url: source }
      if (!options.document && mimetype.startsWith('image/')) {
         return sock.sendMessage(
            chat,
            { image: media, caption, ...viewOnce } as unknown as AnyMessageContent,
            sendOptions
         )
      }
      if (!options.document && mimetype.startsWith('video/')) {
         return sock.sendMessage(
            chat,
            {
               video: media,
               caption,
               gifPlayback: options.gifPlayback,
               seconds: options.seconds,
               ...viewOnce
            } as unknown as AnyMessageContent,
            sendOptions
         )
      }
      if (!options.document && mimetype.startsWith('audio/')) {
         return sock.sendMessage(
            chat,
            { audio: media, ptt: false, mimetype, seconds: options.seconds, ...viewOnce },
            sendOptions
         )
      }
      return sock.sendMessage(
         chat,
         {
            document: media,
            mimetype,
            fileName: name,
            caption,
            ...viewOnce
         } as unknown as AnyMessageContent,
         sendOptions
      )
   }

   const buffer = await getBuffer(source)
   const detected = await fileTypeFromBuffer(buffer)
   const mimetype = options.mimetype ?? detected?.mime ?? 'application/octet-stream'
   const name = filename || `file.${detected?.ext ?? 'bin'}`
   const thumbnail = options.thumbnail ? await thumbnailToJpeg(options.thumbnail) : undefined
   // Baileys types jpegThumbnail as a string, but WhatsApp expects the raw JPEG bytes.
   const thumb = thumbnail ? { jpegThumbnail: thumbnail } : {}

   if (options.photo_live) {
      const isVideo =
         (detected?.mime ?? '').startsWith('video/') ||
         (options.mimetype ?? '').startsWith('video/')
      if (!isVideo) {
         throw new ZirconiumError('photo_live requires a video source.', 'UNSUPPORTED_MEDIA')
      }
      const frame = await toJpeg(buffer)
      const photoMessage = await sock.sendMessage(
         chat,
         { image: frame, caption, ...thumb } as unknown as AnyMessageContent,
         sendOptions
      )
      if (!photoMessage) return undefined
      await sock.sendMessage(
         chat,
         {
            video: buffer,
            association: { type: 'MOTION_PHOTO', parent: photoMessage },
            ...thumb
         } as unknown as AnyMessageContent,
         sendOptions
      )
      return photoMessage
   }

   if (!options.document && mimetype.startsWith('image/')) {
      return sock.sendMessage(
         chat,
         { image: buffer, caption, ...thumb, ...viewOnce } as unknown as AnyMessageContent,
         sendOptions
      )
   }
   if (!options.document && mimetype.startsWith('video/')) {
      return sock.sendMessage(
         chat,
         {
            video: buffer,
            caption,
            gifPlayback: options.gifPlayback,
            seconds: options.seconds,
            ...thumb,
            ...viewOnce
         } as unknown as AnyMessageContent,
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
      let audio = buffer
      if (options.APIC && !/ogg|opus/i.test(mimetype)) {
         const coverBuffer = await getBuffer(options.APIC)
         const coverMime = await mimeOf(coverBuffer)
         const cover = coverMime === 'image/jpeg' ? coverBuffer : await toJpeg(coverBuffer)
         audio = await withAudioCover(audio, cover, mimetype)
      }
      return sock.sendMessage(
         chat,
         { audio, ptt: false, mimetype, seconds: options.seconds, ...viewOnce },
         sendOptions
      )
   }
   return sock.sendMessage(
      chat,
      {
         document: buffer,
         mimetype,
         fileName: name,
         caption,
         ...thumb,
         ...viewOnce
      } as unknown as AnyMessageContent,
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
      items.map(async (item) => {
         const buffer = await getBuffer(item.url)
         const detected = await fileTypeFromBuffer(buffer)
         const type = item.type ?? (detected?.mime.startsWith('video/') ? 'video' : 'image')
         return { buffer, caption: item.caption, type }
      })
   )
   const expectedImageCount = resolved.filter((item) => item.type === 'image').length
   const expectedVideoCount = resolved.filter((item) => item.type === 'video').length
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
