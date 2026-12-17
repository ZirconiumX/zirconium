import type { InteractiveHeader, WAMessage, WASocket } from 'baileys'
import { fileTypeFromBuffer } from 'file-type'
import { getBuffer } from '../../core/utils.js'
import { type QuotedLike, quotedOf } from '../quote.js'
import { buttonParams, mediaHeader, type RawButton } from './shared.js'

export interface ReplyButtonOptions {
   /** Main text (required). */
   text: string
   /** Footer text (required). */
   footer: string
   media?: string | Buffer
   document?: { filename: string }
   location?: { name: string; description?: string }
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
   return sock.sendMessage(
      chat,
      {
         replyButtons: {
            body: options.text,
            footer: options.footer,
            ...(header ? { header } : {}),
            buttons: buttons.map((button) => {
               const params = buttonParams(button)
               if (button.name && button.name !== 'quick_reply') {
                  return {
                     buttonId: String(params.id ?? button.command ?? button.name),
                     buttonText: {
                        displayText: String(params.display_text ?? button.text ?? button.name)
                     },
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
      },
      quoted ? { quoted } : {}
   )
}
