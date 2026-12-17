import { fileTypeFromBuffer } from 'file-type'
import type { InteractiveHeader, NativeFlowButton } from 'baileys'
import { ZirconiumError } from '../../core/errors.js'
import { getBuffer } from '../../core/utils.js'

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

export function buttonParams(button: RawButton): Record<string, any> {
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

export function buttonsOf(buttons: RawButton[]): NativeFlowButton[] {
   return buttons
      .map(toNativeFlowButton)
      .filter((button): button is NativeFlowButton => Boolean(button))
}

export async function mediaHeader(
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
