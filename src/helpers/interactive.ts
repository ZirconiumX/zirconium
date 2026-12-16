import { fileTypeFromBuffer } from 'file-type'
import type {
   InteractiveCarouselCard,
   InteractiveHeader,
   NativeFlowButton,
   WAMessage,
   WASocket
} from 'baileys'
import { ZirconiumError } from '../errors.js'
import { getBuffer } from '../utils.js'
import { quotedOf, type QuotedLike } from './quote.js'

/**
 * Button input compatible with the classic bot style
 * ({ name, buttonParamsJson }) as well as simple { text, command } pairs.
 */
export interface RawButton {
   name?: string
   buttonParamsJson?: string
   params?: Record<string, unknown>
   text?: string
   command?: string
}

function buttonParams(button: RawButton): Record<string, any> {
   if (button.params) return button.params
   if (button.buttonParamsJson) {
      try {
         return JSON.parse(button.buttonParamsJson)
      } catch {
         return {}
      }
   }
   return {}
}

/**
 * Convert a raw button into a Baileys native flow button.
 */
export function toNativeFlowButton(button: RawButton): NativeFlowButton | undefined {
   const params = buttonParams(button)
   const text = params.display_text ?? button.text ?? ''
   switch (button.name) {
      case 'quick_reply':
         return { type: 'quick_reply', id: String(params.id ?? button.command ?? ''), text }
      case 'cta_url':
         return {
            type: 'cta_url',
            text,
            url: String(params.url ?? ''),
            ...(params.merchant_url ? { merchantUrl: String(params.merchant_url) } : {})
         }
      case 'cta_copy':
         return { type: 'cta_copy', text, code: String(params.copy_code ?? '') }
      case 'cta_call':
         return { type: 'cta_call', text, phoneNumber: String(params.phone_number ?? '') }
      case 'single_select':
         return {
            type: 'single_select',
            title: String(params.title ?? 'Select'),
            sections: (params.sections ?? []).map((section: any) => ({
               title: section.title,
               rows: (section.rows ?? []).map((row: any) => ({
                  id: String(row.id ?? ''),
                  title: String(row.title ?? ''),
                  description: row.description
               }))
            }))
         }
      default:
         if (button.name) {
            return {
               name: button.name,
               buttonParamsJson: button.buttonParamsJson ?? JSON.stringify(params)
            }
         }
         if (button.text && button.command) {
            return { type: 'quick_reply', id: button.command, text: button.text }
         }
         return undefined
   }
}

function buttonsOf(buttons: RawButton[]): NativeFlowButton[] {
   return buttons
      .map(toNativeFlowButton)
      .filter((button): button is NativeFlowButton => Boolean(button))
}

async function mediaHeader(
   source: string | Buffer,
   title?: string
): Promise<InteractiveHeader> {
   const buffer = await getBuffer(source)
   const mime = (await fileTypeFromBuffer(buffer))?.mime ?? ''
   const base = title ? { title } : {}
   if (mime.startsWith('image/')) return { ...base, image: buffer }
   if (mime.startsWith('video/')) return { ...base, video: buffer }
   throw new ZirconiumError(
      'Interactive headers only support image or video media.',
      'UNSUPPORTED_MEDIA'
   )
}

export interface IAMessageOptions {
   header?: string
   content?: string
   footer?: string
   /** Header media (image or video). */
   media?: string | Buffer
   /** Reserved: product style is not implemented yet. */
   v2?: boolean
   /** Turn the buttons into a selectable list under one button. */
   multiple?: {
      name?: string
      code?: string
      list_title?: string
      button_title?: string
   }
}

/**
 * Send an interactive message with native flow buttons.
 */
export async function sendIAMessage(
   sock: WASocket,
   chat: string,
   buttons: RawButton[],
   m?: QuotedLike,
   options: IAMessageOptions = {}
): Promise<WAMessage | undefined> {
   const nativeButtons = buttonsOf(buttons)
   if (options.multiple) {
      nativeButtons.push({
         type: 'single_select',
         title: options.multiple.button_title ?? 'Tap Here!',
         sections: [
            {
               title: options.multiple.list_title ?? options.multiple.name ?? 'Select',
               rows: buttons.map((button, index) => {
                  const params = buttonParams(button)
                  return {
                     id: String(params.id ?? button.command ?? params.url ?? `row_${index}`),
                     title: String(params.display_text ?? button.text ?? `Option ${index + 1}`),
                     description: ''
                  }
               })
            }
         ]
      })
   }
   const header = options.media
      ? await mediaHeader(options.media, options.header)
      : options.header
        ? { title: options.header }
        : undefined
   const quoted = quotedOf(m)
   return sock.sendMessage(chat, {
      interactive: {
         ...(options.content ? { body: options.content } : {}),
         ...(options.footer ? { footer: options.footer } : {}),
         ...(header ? { header } : {}),
         nativeFlow: { buttons: nativeButtons }
      }
   }, quoted ? { quoted } : {})
}

export interface CarouselCard {
   header?: { imageMessage?: string | Buffer, videoMessage?: string | Buffer }
   body?: { text?: string }
   footer?: string
   nativeFlowMessage?: { buttons?: RawButton[] }
   buttons?: RawButton[]
   image?: string | Buffer
   text?: string
}

/**
 * Send an interactive carousel.
 */
export async function sendCarousel(
   sock: WASocket,
   chat: string,
   cards: CarouselCard[],
   m?: QuotedLike,
   options: { content?: string } = {}
): Promise<WAMessage | undefined> {
   const converted: InteractiveCarouselCard[] = await Promise.all(
      cards.map(async card => {
         const media = card.header?.imageMessage ?? card.header?.videoMessage ?? card.image
         const header: InteractiveHeader = media
            ? await mediaHeader(media)
            : { title: card.text ?? '' }
         const buttons = buttonsOf(card.nativeFlowMessage?.buttons ?? card.buttons ?? [])
         return {
            header,
            ...(card.body?.text ? { body: card.body.text } : {}),
            ...(card.footer ? { footer: card.footer } : {}),
            buttons
         }
      })
   )
   const quoted = quotedOf(m)
   return sock.sendMessage(chat, {
      interactive: {
         ...(options.content ? { body: options.content } : {}),
         carousel: { cards: converted }
      }
   }, quoted ? { quoted } : {})
}

export interface ReplyButtonOptions {
   /** Main text (required). */
   text: string
   /** Footer text (required). */
   footer: string
   media?: string | Buffer
   document?: { filename: string }
   location?: { name: string, description?: string }
}

async function replyHeader(options: ReplyButtonOptions): Promise<InteractiveHeader | undefined> {
   if (options.document && options.media) {
      const buffer = await getBuffer(options.media)
      const mime = (await fileTypeFromBuffer(buffer))?.mime ?? 'application/octet-stream'
      return { document: buffer, mimetype: mime, fileName: options.document.filename }
   }
   if (options.location) {
      return {
         location: {
            degreesLatitude: 0,
            degreesLongitude: 0,
            name: options.location.name,
            address: options.location.description
         }
      }
   }
   if (options.media) return mediaHeader(options.media)
   return undefined
}

/**
 * Send legacy reply buttons (buttonsMessage), optionally with a media,
 * document or location header.
 */
export async function replyButton(
   sock: WASocket,
   chat: string,
   buttons: RawButton[],
   m?: QuotedLike,
   options: ReplyButtonOptions = { text: '', footer: '' }
): Promise<WAMessage | undefined> {
   const header = await replyHeader(options)
   const quoted = quotedOf(m)
   return sock.sendMessage(chat, {
      replyButtons: {
         body: options.text,
         footer: options.footer,
         ...(header ? { header } : {}),
         buttons: buttons.map(button => {
            const params = buttonParams(button)
            if (button.name && button.name !== 'quick_reply') {
               return {
                  buttonId: String(params.id ?? button.command ?? button.name),
                  buttonText: { displayText: String(params.display_text ?? button.text ?? button.name) },
                  type: 1,
                  nativeFlowInfo: {
                     name: button.name,
                     buttonParamsJson: button.buttonParamsJson ?? JSON.stringify(params)
                  }
               }
            }
            return {
               buttonId: String(params.id ?? button.command ?? ''),
               buttonText: { displayText: String(params.display_text ?? button.text ?? '') },
               type: 1
            }
         })
      }
   }, quoted ? { quoted } : {})
}
