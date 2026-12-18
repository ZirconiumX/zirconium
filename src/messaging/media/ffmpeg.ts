import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ZirconiumError } from '../../core/errors.js'

let ffmpegAvailable: boolean | undefined

/**
 * Check (once) whether ffmpeg is available in PATH.
 */
export async function hasFfmpeg(): Promise<boolean> {
   if (ffmpegAvailable !== undefined) return ffmpegAvailable
   ffmpegAvailable = await new Promise<boolean>((resolve) => {
      const child = spawn('ffmpeg', ['-version'], { stdio: 'ignore' })
      child.on('error', () => resolve(false))
      child.on('close', (code) => resolve(code === 0))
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
      child.on('error', (error) =>
         reject(
            new ZirconiumError(`Failed to run ffmpeg: ${error.message}`, 'NO_FFMPEG', {
               cause: error
            })
         )
      )
      child.on('close', (code) => {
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
           '-t',
           '10',
           '-vf',
           'fps=15,scale=512:512:force_original_aspect_ratio=decrease',
           '-c:v',
           'libwebp',
           '-lossless',
           '0',
           '-q:v',
           '60',
           '-loop',
           '0',
           '-an',
           '-f',
           'webp'
        ]
      : [
           '-frames:v',
           '1',
           '-vf',
           'scale=512:512:force_original_aspect_ratio=decrease',
           '-c:v',
           'libwebp',
           '-lossless',
           '0',
           '-q:v',
           '80',
           '-an',
           '-f',
           'webp'
        ]
   return runFfmpeg(args, input)
}

/**
 * Convert audio into an OGG/Opus voice note.
 */
export function toVoiceNote(input: Buffer): Promise<Buffer> {
   return runFfmpeg(
      [
         '-vn',
         '-ar',
         '48000',
         '-ac',
         '1',
         '-c:a',
         'libopus',
         '-b:a',
         '64k',
         '-avoid_negative_ts',
         'make_zero',
         '-f',
         'ogg'
      ],
      input
   )
}

async function runFfmpegCommand(args: string[]): Promise<void> {
   if (!(await hasFfmpeg())) {
      throw new ZirconiumError(
         'ffmpeg is required for this operation but was not found in PATH.',
         'NO_FFMPEG'
      )
   }
   await new Promise<void>((resolve, reject) => {
      const child = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], {
         stdio: ['ignore', 'ignore', 'pipe']
      })
      const errors: Buffer[] = []
      child.stderr?.on('data', (chunk: Buffer) => errors.push(chunk))
      child.on('error', (error) =>
         reject(
            new ZirconiumError(`Failed to run ffmpeg: ${error.message}`, 'NO_FFMPEG', {
               cause: error
            })
         )
      )
      child.on('close', (code) => {
         if (code === 0) resolve()
         else
            reject(
               new ZirconiumError(
                  `ffmpeg exited with code ${code}: ${Buffer.concat(errors).toString().trim()}`,
                  'UNSUPPORTED_MEDIA'
               )
            )
      })
   })
}

/**
 * Attach cover art to an audio file (ID3 APIC for mp3, attached picture for
 * m4a/mp4). FFmpeg needs two inputs, so the buffers go through temp files.
 * Not supported for OGG/Opus voice notes.
 */
export async function withAudioCover(
   audio: Buffer,
   cover: Buffer,
   mimetype = 'audio/mpeg'
): Promise<Buffer> {
   if (!(await hasFfmpeg())) {
      throw new ZirconiumError(
         'ffmpeg is required for this operation but was not found in PATH.',
         'NO_FFMPEG'
      )
   }
   const directory = await mkdtemp(join(tmpdir(), 'zirconium-cover-'))
   try {
      const audioPath = join(directory, 'audio')
      const coverPath = join(directory, 'cover.jpg')
      await writeFile(audioPath, audio)
      await writeFile(coverPath, cover)
      const mp4 = /mp4|m4a|aac/i.test(mimetype)
      const output = join(directory, mp4 ? 'output.m4a' : 'output.mp3')
      const args = [
         '-i',
         audioPath,
         '-i',
         coverPath,
         '-map',
         '0:a',
         '-map',
         '1:v',
         '-c:a',
         'copy',
         '-c:v',
         'mjpeg'
      ]
      if (mp4) {
         args.push('-disposition:v', 'attached_pic', '-f', 'mp4')
      } else {
         args.push(
            '-id3v2_version',
            '3',
            '-metadata:s:v',
            'title=Album cover',
            '-metadata:s:v',
            'comment=Cover (front)',
            '-f',
            'mp3'
         )
      }
      args.push(output)
      await runFfmpegCommand(args)
      return await readFile(output)
   } finally {
      await rm(directory, { recursive: true, force: true })
   }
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
   if (
      webp.subarray(0, 4).toString('ascii') !== 'RIFF' ||
      webp.subarray(8, 12).toString('ascii') !== 'WEBP'
   ) {
      throw new ZirconiumError('Sticker metadata requires a webp file.', 'UNSUPPORTED_MEDIA')
   }
   const json = Buffer.from(
      JSON.stringify({ 'sticker-pack-id': randomUUID(), emojis: ['🤖'], ...metadata }),
      'utf-8'
   )
   const header = Buffer.from([
      0x49,
      0x49,
      0x2a,
      0x00,
      0x08,
      0x00,
      0x00,
      0x00, // TIFF little endian header
      0x01,
      0x00, // one IFD entry
      0x41,
      0x57, // tag "WA" (0x5741)
      0x07,
      0x00, // type UNDEFINED
      0x00,
      0x00,
      0x00,
      0x00, // value count (filled below)
      0x16,
      0x00,
      0x00,
      0x00 // value offset (22)
   ])
   header.writeUInt32LE(json.length, 14)
   return replaceExifChunk(webp, Buffer.concat([header, json]))
}

interface WebpChunk {
   fourcc: string
   data: Buffer
}

function readChunks(webp: Buffer): WebpChunk[] {
   const chunks: WebpChunk[] = []
   let offset = 12
   while (offset + 8 <= webp.length) {
      const fourcc = webp.subarray(offset, offset + 4).toString('ascii')
      const size = webp.readUInt32LE(offset + 4)
      const total = 8 + size + (size % 2)
      chunks.push({ fourcc, data: webp.subarray(offset, Math.min(offset + total, webp.length)) })
      offset += total
   }
   return chunks
}

function webpDimensions(chunks: WebpChunk[]): { width: number; height: number } {
   const vp8x = chunks.find((chunk) => chunk.fourcc === 'VP8X')
   if (vp8x) {
      return {
         width: 1 + (vp8x.data[12]! | (vp8x.data[13]! << 8) | (vp8x.data[14]! << 16)),
         height: 1 + (vp8x.data[15]! | (vp8x.data[16]! << 8) | (vp8x.data[17]! << 16))
      }
   }
   const vp8 = chunks.find((chunk) => chunk.fourcc === 'VP8 ' && chunk.data.length >= 18)
   if (vp8) {
      return {
         width: vp8.data.readUInt16LE(14) & 0x3fff,
         height: vp8.data.readUInt16LE(16) & 0x3fff
      }
   }
   const vp8l = chunks.find((chunk) => chunk.fourcc === 'VP8L' && chunk.data.length >= 13)
   if (vp8l) {
      const bits = vp8l.data.readUInt32LE(9)
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
   }
   // Metadata-only fixtures may not carry a decodable image header.
   return { width: 512, height: 512 }
}

function writeUInt24LE(buffer: Buffer, value: number, offset: number): void {
   buffer[offset] = value & 0xff
   buffer[offset + 1] = (value >> 8) & 0xff
   buffer[offset + 2] = (value >> 16) & 0xff
}

/**
 * Replace the EXIF chunk of a webp. WebP only allows metadata in the extended
 * format, so a VP8X chunk with the EXIF flag is inserted (or updated) first.
 */
function replaceExifChunk(webp: Buffer, exif: Buffer): Buffer {
   const chunks = readChunks(webp).filter((chunk) => chunk.fourcc !== 'EXIF')
   const hasAlpha = chunks.some((chunk) => chunk.fourcc === 'ALPH')
   const hasAnimation = chunks.some((chunk) => chunk.fourcc === 'ANIM')
   const vp8xIndex = chunks.findIndex((chunk) => chunk.fourcc === 'VP8X')

   if (vp8xIndex >= 0) {
      const vp8x = Buffer.from(chunks[vp8xIndex]!.data)
      vp8x[8] = vp8x[8]! | 0x08 // EXIF flag
      chunks[vp8xIndex] = { fourcc: 'VP8X', data: vp8x }
   } else {
      const { width, height } = webpDimensions(chunks)
      const payload = Buffer.alloc(10)
      payload.writeUInt32LE(0x08 | (hasAlpha ? 0x10 : 0) | (hasAnimation ? 0x02 : 0), 0)
      writeUInt24LE(payload, width - 1, 4)
      writeUInt24LE(payload, height - 1, 7)
      const chunk = Buffer.alloc(8 + payload.length)
      chunk.write('VP8X', 0, 'ascii')
      chunk.writeUInt32LE(payload.length, 4)
      payload.copy(chunk, 8)
      chunks.unshift({ fourcc: 'VP8X', data: chunk })
   }

   const exifChunk = Buffer.alloc(8 + exif.length + (exif.length % 2))
   exifChunk.write('EXIF', 0, 'ascii')
   exifChunk.writeUInt32LE(exif.length, 4)
   exif.copy(exifChunk, 8)
   chunks.push({ fourcc: 'EXIF', data: exifChunk })

   const result = Buffer.concat([
      Buffer.from('RIFF'),
      Buffer.alloc(4),
      Buffer.from('WEBP'),
      ...chunks.map((chunk) => chunk.data)
   ])
   result.writeUInt32LE(result.length - 8, 4)
   return result
}
