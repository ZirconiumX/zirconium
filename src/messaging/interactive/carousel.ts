import type { InteractiveCarouselCard, InteractiveHeader, WAMessage, WASocket } from 'baileys'
import { ZirconiumError } from '../../core/errors.js'
import { type QuotedLike, quotedOf } from '../quote.js'
import { buttonsOf, mediaHeader, type RawButton } from './shared.js'

export interface CarouselCard {
   header?: { imageMessage?: string | Buffer; videoMessage?: string | Buffer }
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
      cards.map(async (card) => {
         const media = card.header?.imageMessage ?? card.header?.videoMessage ?? card.image
         if (!media) {
            throw new ZirconiumError(
               'WhatsApp requires every carousel card to have an image or video header.',
               'INVALID_BUTTONS'
            )
         }
         const header: InteractiveHeader = await mediaHeader(media)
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
   return sock.sendMessage(
      chat,
      {
         interactive: {
            ...(options.content ? { body: options.content } : {}),
            carousel: { cards: converted }
         }
      },
      quoted ? { quoted } : {}
   )
}
