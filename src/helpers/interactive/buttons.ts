import type { WAMessage, WASocket } from 'baileys'
import { quotedOf, type QuotedLike } from '../quote.js'
import { buttonParams, buttonsOf, mediaHeader, type RawButton } from './shared.js'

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
