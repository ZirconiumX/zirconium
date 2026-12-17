import type { WASocket } from 'baileys'
import { describe, expect, it } from 'vitest'
import {
   addStickerMetadata,
   hasFfmpeg,
   runFfmpeg,
   toJpeg,
   toSticker,
   toVoiceNote,
   withAudioCover
} from '../../src/messaging/media/ffmpeg.js'
import { sendFile } from '../../src/messaging/media/upload.js'

// A valid 1x1 transparent PNG.
const PNG = Buffer.from(
   'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
   'base64'
)

// 16-bit PCM mono WAV, 16 kHz, ~0.2 s of a 440 Hz sine wave.
function wavFixture(durationSeconds = 0.2, frequency = 440, sampleRate = 16000): Buffer {
   const sampleCount = Math.round(sampleRate * durationSeconds)
   const data = Buffer.alloc(sampleCount * 2)
   for (let i = 0; i < sampleCount; i += 1) {
      const sample = Math.sin((2 * Math.PI * frequency * i) / sampleRate)
      data.writeInt16LE(Math.round(sample * 0.3 * 0x7fff), i * 2)
   }
   const header = Buffer.alloc(44)
   header.write('RIFF', 0, 'ascii')
   header.writeUInt32LE(36 + data.length, 4)
   header.write('WAVE', 8, 'ascii')
   header.write('fmt ', 12, 'ascii')
   header.writeUInt32LE(16, 16) // fmt chunk size
   header.writeUInt16LE(1, 20) // PCM
   header.writeUInt16LE(1, 22) // mono
   header.writeUInt32LE(sampleRate, 24)
   header.writeUInt32LE(sampleRate * 2, 28) // byte rate
   header.writeUInt16LE(2, 32) // block align
   header.writeUInt16LE(16, 34) // bits per sample
   header.write('data', 36, 'ascii')
   header.writeUInt32LE(data.length, 40)
   return Buffer.concat([header, data])
}

const WAV = wavFixture()
const ffmpegAvailable = await hasFfmpeg()

describe.skipIf(!ffmpegAvailable)('ffmpeg conversions', () => {
   it('converts a png to jpeg', async () => {
      const jpeg = await toJpeg(PNG)
      expect(jpeg.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]))
   })

   it('converts a png to a webp sticker and embeds metadata', async () => {
      const sticker = await toSticker(PNG)
      expect(sticker.subarray(0, 4).toString('ascii')).toBe('RIFF')
      expect(sticker.subarray(8, 12).toString('ascii')).toBe('WEBP')
      const annotated = addStickerMetadata(sticker, { 'sticker-pack-name': 'Test Pack' })
      expect(annotated.subarray(0, 4).toString('ascii')).toBe('RIFF')
      expect(annotated.subarray(8, 12).toString('ascii')).toBe('WEBP')
      expect(annotated.length).toBeGreaterThan(sticker.length)
   })

   it('converts a wav to an ogg voice note', async () => {
      const voiceNote = await toVoiceNote(WAV)
      expect(voiceNote.subarray(0, 4).toString('ascii')).toBe('OggS')
   })

   it('rejects invalid media with UNSUPPORTED_MEDIA', async () => {
      await expect(
         runFfmpeg(
            ['-frames:v', '1', '-f', 'image2pipe', '-c:v', 'mjpeg'],
            Buffer.from('not media')
         )
      ).rejects.toMatchObject({ code: 'UNSUPPORTED_MEDIA' })
   })

   it('attaches cover art to an mp3', async () => {
      const mp3 = await runFfmpeg(['-c:a', 'libmp3lame', '-f', 'mp3'], WAV)
      const cover = await toJpeg(PNG)
      const tagged = await withAudioCover(mp3, cover)
      expect(tagged.subarray(0, 3).toString('ascii')).toBe('ID3')
      expect(tagged.includes(Buffer.from('APIC'))).toBe(true)
   })

   it('sendFile applies APIC to audio', async () => {
      const mp3 = await runFfmpeg(['-c:a', 'libmp3lame', '-f', 'mp3'], WAV)
      const cover = await toJpeg(PNG)
      const sent: any[] = []
      const sock = {
         sendMessage: async (_jid: string, content: any) => {
            sent.push(content)
            return undefined
         }
      }
      await sendFile(sock as unknown as WASocket, 'chat', mp3, 'audio.mp3', '', undefined, {
         APIC: cover
      })
      expect(sent[0].audio.includes(Buffer.from('APIC'))).toBe(true)
   })
})
