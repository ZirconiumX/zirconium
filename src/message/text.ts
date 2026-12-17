import type { MessageContext } from '../types/message.js'

export function toNumber(value: unknown): number {
   if (typeof value === 'number') return value
   if (typeof value === 'bigint') return Number(value)
   if (value && typeof (value as { toNumber?: () => number }).toNumber === 'function') {
      return (value as { toNumber: () => number }).toNumber()
   }
   return Number(value ?? 0)
}

export function optionalNumber(value: unknown): number | undefined {
   if (value === undefined || value === null) return undefined
   const result = toNumber(value)
   return Number.isFinite(result) ? result : undefined
}

export function extractText(content: Record<string, any>, mtype: string): string {
   const msg = (content[mtype] ?? {}) as Record<string, any>
   switch (mtype) {
      case 'conversation':
         return content.conversation ?? ''
      case 'extendedTextMessage':
         return msg.text ?? ''
      case 'imageMessage':
      case 'videoMessage':
      case 'documentMessage':
         return msg.caption ?? ''
      case 'buttonsMessage':
         return msg.contentText ?? msg.headerText ?? ''
      case 'listMessage':
         return msg.description ?? msg.title ?? ''
      case 'templateMessage':
         return (
            msg.hydratedTemplate?.hydratedContentText ??
            msg.hydratedFourRowTemplate?.hydratedContentText ??
            ''
         )
      case 'interactiveMessage':
         return msg.body?.text ?? ''
      case 'pollCreationMessage':
      case 'pollCreationMessageV2':
      case 'pollCreationMessageV3':
         return msg.name ?? ''
      default:
         return msg.text ?? msg.caption ?? ''
   }
}

export function extractBody(msg: Record<string, any>, text: string): string {
   return (
      text ||
      msg.selectedButtonId ||
      msg.singleSelectReply?.selectedRowId ||
      msg.selectedId ||
      msg.nativeFlowResponseMessage?.paramsJson ||
      ''
   )
}

export function extractPoll(msg: Record<string, any>): MessageContext['poll'] {
   const options = (msg.options ?? [])
      .map((option: any) => (typeof option === 'string' ? option : (option?.optionName ?? '')))
      .filter(Boolean)
   return {
      name: msg.name ?? '',
      options,
      multiselect: Number(msg.selectableOptionsCount ?? 0) > 1
   }
}
