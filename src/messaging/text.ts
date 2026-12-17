import {
   generateMessageIDV2,
   getWAUploadToServer,
   prepareWAMessageMedia,
   type WAMessage,
   type WAMessageKey,
   type WASocket,
   type WAUrlInfo
} from 'baileys'
import { ZirconiumError } from '../core/errors.js'
import { getBuffer, mimeOf, sleep } from '../core/utils.js'
import { toJpeg } from './media/index.js'
import { type QuotedLike, quotedOf } from './quote.js'
import { relayContent } from './relay.js'

export type { QuotedLike } from './quote.js'

export interface TextOptions {
   mentions?: string[]
   ephemeralExpiration?: number
}

/**
 * Send a text message, optionally quoting another message.
 */
export function reply(
   sock: WASocket,
   chat: string,
   text: string,
   m?: QuotedLike,
   options: TextOptions = {}
): Promise<WAMessage | undefined> {
   const quoted = quotedOf(m)
   return sock.sendMessage(
      chat,
      { text },
      {
         ...(quoted ? { quoted } : {}),
         ...(options.mentions ? { mentions: options.mentions } : {}),
         ...(options.ephemeralExpiration !== undefined
            ? { ephemeralExpiration: options.ephemeralExpiration }
            : {})
      }
   )
}

/**
 * React to a message.
 */
export function sendReact(
   sock: WASocket,
   chat: string,
   emoji: string,
   key: WAMessageKey
): Promise<WAMessage | undefined> {
   return sock.sendMessage(chat, { react: { text: emoji, key } })
}

export interface ProgressOptions extends TextOptions {
   /** Number of animation steps. */
   steps?: number
   /** Delay between steps in milliseconds. */
   interval?: number
}

/**
 * Animate a progress bar by editing a message, then leave the final text.
 */
export async function sendProgress(
   sock: WASocket,
   chat: string,
   text: string,
   m?: QuotedLike,
   options: ProgressOptions = {}
): Promise<void> {
   const steps = Math.max(1, options.steps ?? 5)
   const interval = options.interval ?? 400
   const quoted = quotedOf(m)
   const bar = (percent: number): string => {
      const filled = Math.round(percent / 10)
      return `${'█'.repeat(filled)}${'░'.repeat(10 - filled)} ${percent}%`
   }
   const withQuote = quoted ? { quoted } : {}
   try {
      const sent = await sock.sendMessage(chat, { text: bar(0) }, withQuote)
      const key = sent?.key
      if (key) {
         for (let step = 1; step <= steps; step++) {
            await sleep(interval)
            await sock.sendMessage(chat, {
               text: bar(Math.round((step * 100) / steps)),
               edit: key
            })
         }
         await sock.sendMessage(chat, { text, edit: key })
         return
      }
   } catch {
      // fall through to a plain message
   }
   await sock.sendMessage(chat, { text }, withQuote)
}

export interface ModifyOptions extends TextOptions {
   title?: string
   description?: string
   /** Thumbnail as a path, URL or Buffer. Converted to JPEG when needed. */
   thumbnail?: string | Buffer
   url?: string
   /** Upload the thumbnail as high quality media instead of a small inline preview. */
   largeThumb?: boolean
   /**
    * Render an external ad reply card instead of a link preview.
    * `true` shows the ad attribution, `false` hides it.
    */
   ads?: boolean
   /** Force the link preview rendering even when `ads` is set. */
   type?: 'preview-link'
   /** Not supported: WhatsApp has no documented field for it. */
   ratio?: 'landscape' | 'portrait' | 'square'
   /** Not supported: WhatsApp has no documented field for it. */
   icon?: string
}

async function thumbnailToJpeg(source: string | Buffer): Promise<Buffer> {
   const buffer = await getBuffer(source)
   const mime = await mimeOf(buffer)
   return mime === 'image/jpeg' ? buffer : toJpeg(buffer)
}

/**
 * Send a text message with a custom link preview (title + thumbnail).
 */
export async function sendMessageModify(
   sock: WASocket,
   chat: string,
   text: string,
   m?: QuotedLike,
   options: ModifyOptions = {}
): Promise<WAMessage | undefined> {
   if (options.ratio || options.icon) {
      throw new ZirconiumError(
         'ratio/icon are not supported: WhatsApp has no documented field for them.',
         'NOT_SUPPORTED'
      )
   }
   const url = options.url ?? ''
   const jpegThumbnail = options.thumbnail ? await thumbnailToJpeg(options.thumbnail) : undefined
   const quoted = quotedOf(m)
   const sendOptions = {
      ...(quoted ? { quoted } : {}),
      ...(options.mentions ? { mentions: options.mentions } : {})
   }

   if (options.ads !== undefined && options.type !== 'preview-link') {
      return sock.sendMessage(
         chat,
         {
            text,
            contextInfo: {
               externalAdReply: {
                  title: options.title ?? '',
                  body: text,
                  ...(url ? { sourceUrl: url } : {}),
                  ...(jpegThumbnail ? { thumbnail: jpegThumbnail } : {}),
                  renderLargerThumbnail: Boolean(options.largeThumb),
                  showAdAttribution: Boolean(options.ads)
               }
            }
         },
         sendOptions
      )
   }

   const linkPreview: WAUrlInfo = {
      'canonical-url': url,
      'matched-text': url,
      title: options.title ?? '',
      description: options.description ?? '',
      ...(jpegThumbnail ? { jpegThumbnail } : {})
   }
   if (options.largeThumb && jpegThumbnail) {
      const upload = getWAUploadToServer(sock.ws.config, sock.refreshMediaConn)
      const prepared = await prepareWAMessageMedia(
         { image: jpegThumbnail },
         { upload, logger: sock.ws.config.logger }
      )
      if (prepared.imageMessage) linkPreview.highQualityThumbnail = prepared.imageMessage
   }
   return sock.sendMessage(chat, { text, linkPreview }, sendOptions)
}

function fakeQuoted(chat: string, text: string): WAMessage {
   return {
      key: { remoteJid: chat, fromMe: true, id: generateMessageIDV2() },
      message: { conversation: text },
      messageTimestamp: Math.floor(Date.now() / 1000)
   }
}

/**
 * Same as sendMessageModify, but quoting a fake message.
 * `quoted` can be a real message or a string used as the fake quote text.
 */
export function sendMessageModifyV2(
   sock: WASocket,
   chat: string,
   text: string,
   quoted: QuotedLike | string,
   options: ModifyOptions = {}
): Promise<WAMessage | undefined> {
   return sendMessageModify(
      sock,
      chat,
      text,
      typeof quoted === 'string' ? fakeQuoted(chat, quoted) : quoted,
      options
   )
}

/**
 * Send a text message quoting a fake message.
 */
export function sendMessageVerify(
   sock: WASocket,
   chat: string,
   text: string,
   fakeQuoteText: string
): Promise<WAMessage | undefined> {
   return sendMessageModifyV2(sock, chat, text, fakeQuoteText)
}

/**
 * Send a text carrying AI bot metadata (best effort; WhatsApp Business only).
 */
export function sendFromAI(
   sock: WASocket,
   chat: string,
   text: string,
   m?: QuotedLike
): Promise<WAMessage> {
   return relayContent(
      sock,
      chat,
      {
         extendedTextMessage: { text },
         messageContextInfo: {
            botMetadata: { invokerJid: sock.user?.id }
         }
      },
      m
   )
}
