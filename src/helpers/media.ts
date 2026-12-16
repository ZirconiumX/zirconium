import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { fileTypeFromBuffer } from 'file-type'
import type { WAMessage, WASocket } from 'baileys'
import { ZirconiumError } from '../errors.js'
import { getBuffer } from '../utils.js'
import { quotedOf, type QuotedLike } from './quote.js'

let ffmpegAvailable: boolean | undefined

/**
 * Check (once) whether ffmpeg is available in PATH.
 */
export async function hasFfmpeg(): Promise<boolean> {
   if (ffmpegAvailable !== undefined) return ffmpegAvailable
   ffmpegAvailable = await new Promise<boolean>(resolve => {
      const child = spawn('ffmpeg', ['-version'], { stdio: 'ignore' })
      child.on('error', () => resolve(false))
      child.on('close', code => resolve(code === 0))
   })
   return ffmpegAvailable
}

/**
 * Run ffmpeg with `input` on stdin and return its stdout.
 */
export async function runFfmpeg(args: string[], input: Buffer): Promise<Buffer> {
   if (!(await hasFfmpeg())) {
      throw new ZirconiumError(
         'ffmpeg is required for this operation but was not found in PATH.',
         'NO_FFMPEG'
      )
   }
   return new Promise<Buffer>((resolve, reject) => {
      const child = spawn(
         'ffmpeg',
         ['-hide_banner', '-loglevel', 'error', '-i', 'pipe:0', ...args, 'pipe:1'],
         { stdio: ['pipe', 'pipe', 'pipe'] }
      )
      const output: Buffer[] = []
      const errors: Buffer[] = []
      child.stdout?.on('data', (chunk: Buffer) => output.push(chunk))
      child.stderr?.on('data', (chunk: Buffer) => errors.push(chunk))
      child.on('error', error =>
         reject(
            new ZirconiumError(`Failed to run ffmpeg: ${error.message}`, 'NO_FFMPEG', {
               cause: error
            })
         )
      )
      child.on('close', code => {
         if (code === 0) resolve(Buffer.concat(output))
         else
            reject(
               new ZirconiumError(
                  `ffmpeg exited with code ${code}: ${Buffer.concat(errors).toString().trim()}`,
                  'UNSUPPORTED_MEDIA'
               )
            )
      })
      child.stdin?.on('error', () => {})
      child.stdin?.end(input)
   })
}

/**
 * Convert any image to JPEG (used for link preview thumbnails).
 */
export function toJpeg(input: Buffer): Promise<Buffer> {
   return runFfmpeg(['-frames:v', '1', '-f', 'image2pipe', '-c:v', 'mjpeg'], input)
}

/**
 * Convert an image or video into a WhatsApp sticker (webp).
 */
export function toSticker(input: Buffer, animated = false): Promise<Buffer> {
   const args = animated
      ? [
           '-t', '10',
           '-vf', 'fps=15,scale=512:512:force_original_aspect_ratio=decrease',
           '-c:v', 'libwebp',
           '-lossless', '0',
           '-q:v', '60',
           '-loop', '0',
           '-an',
           '-f', 'webp'
        ]
      : [
           '-frames:v', '1',
           '-vf', 'scale=512:512:force_original_aspect_ratio=decrease',
           '-c:v', 'libwebp',
           '-lossless', '0',
           '-q:v', '80',
           '-an',
           '-f', 'webp'
        ]
   return runFfmpeg(args, input)
}

/**
 * Convert audio into an OGG/Opus voice note.
 */
export function toVoiceNote(input: Buffer): Promise<Buffer> {
   return runFfmpeg(
      ['-vn', '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '64k', '-f', 'ogg'],
      input
   )
}

export interface StickerMetadata {
   'sticker-pack-id'?: string
   'sticker-pack-name'?: string
   'sticker-pack-publisher'?: string
   emojis?: string[]
   [key: string]: unknown
}

/**
 * Embed WhatsApp sticker metadata (pack name, author, ...) into a webp file.
 */
export function addStickerMetadata(webp: Buffer, metadata: StickerMetadata): Buffer {
   if (webp.subarray(0, 4).toString('ascii') !== 'RIFF' || webp.subarray(8, 12).toString('ascii') !== 'WEBP') {
      throw new ZirconiumError('Sticker metadata requires a webp file.', 'UNSUPPORTED_MEDIA')
   }
   const json = Buffer.from(
      JSON.stringify({ 'sticker-pack-id': randomUUID(), emojis: ['🤖'], ...metadata }),
      'utf-8'
   )
   const header = Buffer.from([
      0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, // TIFF little endian header
      0x01, 0x00,                                    // one IFD entry
      0x41, 0x57,                                    // tag "WA" (0x5741)
      0x07, 0x00,                                    // type UNDEFINED
      0x00, 0x00, 0x00, 0x00,                        // value count (filled below)
      0x16, 0x00, 0x00, 0x00                          // value offset (22)
   ])
   header.writeUInt32LE(json.length, 14)
   return replaceExifChunk(webp, Buffer.concat([header, json]))
}

function replaceExifChunk(webp: Buffer, exif: Buffer): Buffer {
   const parts: Buffer[] = [webp.subarray(0, 12)]
   let offset = 12
   while (offset + 8 <= webp.length) {
      const fourcc = webp.subarray(offset, offset + 4).toString('ascii')
      const size = webp.readUInt32LE(offset + 4)
      const total = 8 + size + (size % 2)
      if (fourcc !== 'EXIF') parts.push(webp.subarray(offset, Math.min(offset + total, webp.length)))
      offset += total
   }
   const chunk = Buffer.alloc(8 + exif.length + (exif.length % 2))
   chunk.write('EXIF', 0, 'ascii')
   chunk.writeUInt32LE(exif.length, 4)
   exif.copy(chunk, 8)
   parts.push(chunk)
   const result = Buffer.concat(parts)
   result.writeUInt32LE(result.length - 8, 4)
   return result
}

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
