import type { NativeFlowButton, WAMessage, WASocket } from 'baileys'
import { ZirconiumError } from '../../core/errors.js'
import { type QuotedLike, quotedOf } from '../quote.js'
import { buttonParams, buttonsOf, mediaHeader, type RawButton } from './shared.js'

const CALL_TO_ACTION_TYPES = new Set(['cta_url', 'cta_call', 'cta_copy'])

function isCallToAction(button: NativeFlowButton): boolean {
   const kind =
      (button as { type?: string; name?: string }).type ??
      (button as { type?: string; name?: string }).name
   return typeof kind === 'string' && CALL_TO_ACTION_TYPES.has(kind)
}

function validateButtons(buttons: NativeFlowButton[]): void {
   const callToActions = buttons.filter(isCallToAction).length
   const quickReplies = buttons.length - callToActions
   if (quickReplies > 0 && callToActions > 0) {
      throw new ZirconiumError(
         'WhatsApp does not render a message that mixes quick replies and call-to-action buttons.',
         'INVALID_BUTTONS'
      )
   }
   if (quickReplies > 10) {
      throw new ZirconiumError(
         `WhatsApp supports at most 10 quick reply buttons, received ${quickReplies}.`,
         'INVALID_BUTTONS'
      )
   }
   if (callToActions > 3) {
      throw new ZirconiumError(
         `WhatsApp supports at most 3 call-to-action buttons, received ${callToActions}.`,
         'INVALID_BUTTONS'
      )
   }
}

export interface IAMessageOptions {
   header?: string
   content?: string
   footer?: string
   /** Header media (image or video). */
   media?: string | Buffer
   /**
    * Request the version 2 (product style) rendering, which shows the media header when media is
    * provided. Best effort: WhatsApp currently renders version 1 only, so this may have no visible
    * effect.
    */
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
   validateButtons(nativeButtons)
   const header = options.media
      ? await mediaHeader(options.media, options.header)
      : options.header
        ? { title: options.header }
        : undefined
   const quoted = quotedOf(m)
   return sock.sendMessage(
      chat,
      {
         interactive: {
            ...(options.content ? { body: options.content } : {}),
            ...(options.footer ? { footer: options.footer } : {}),
            ...(header ? { header } : {}),
            nativeFlow: {
               buttons: nativeButtons,
               ...(options.v2 ? { messageVersion: 2 } : {})
            }
         }
      },
      quoted ? { quoted } : {}
   )
}
