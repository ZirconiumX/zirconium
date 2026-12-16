import type { proto, WAMessage, WASocket } from 'baileys'
import { proto as waProto } from 'baileys'
import { quotedOf, type QuotedLike } from './quote.js'
import { relayContent } from './relay.js'

export interface MetaReel {
   creator?: string
   avatar?: string
   verified?: boolean
   thumbnail: string
   url?: string
   source?: string
}

export interface MetaPost {
   username?: string
   avatar?: string
   verified?: boolean
   caption?: string
   url?: string
   thumbnail: string
   source?: string
   post_type?: string
}

export interface MetaProduct {
   title: string
   image?: string
   sale_price?: string
   price?: string
   brand?: string
   url?: string
}

export type MetaSection =
   | { text: string }
   | { code: { language?: string, code: string } }
   | { table: { title?: string, headers: string[], rows: string[][] } }
   | { muted: string }
   | { suggestions: string[] }
   | { sources: { icon?: string, title: string, url: string }[] }
   | { reels: MetaReel[] }
   | { posts: MetaPost[] }
   | { products: MetaProduct | MetaProduct[] }

export interface MetaOptions {
   title?: string
   mentions?: string[]
}

type SubMessage = proto.IAIRichResponseSubMessage
type SubMessageType = proto.AIRichResponseSubMessageType

function text(messageText: string): SubMessage {
   return { messageType: waProto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_TEXT, messageText }
}

function image(
   url: string | undefined,
   thumbnail: string,
   caption: string,
   tapUrl?: string
): SubMessage {
   return {
      messageType: waProto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_INLINE_IMAGE,
      imageMetadata: {
         imageUrl: {
            imagePreviewUrl: thumbnail,
            imageHighResUrl: thumbnail,
            ...(url ? { sourceUrl: url } : {})
         },
         imageText: caption,
         ...(tapUrl ? { tapLinkUrl: tapUrl } : {})
      }
   }
}

function toSubMessages(section: MetaSection): SubMessage[] {
   if ('text' in section) return [text(section.text)]
   if ('muted' in section) return [text(section.muted)]
   if ('suggestions' in section) return [text(section.suggestions.join(' · '))]
   if ('sources' in section) {
      return [text(section.sources.map(source => `${source.title}: ${source.url}`).join('\n'))]
   }
   if ('code' in section) {
      return [
         {
            messageType: waProto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_CODE,
            codeMetadata: {
               codeLanguage: section.code.language ?? '',
               codeBlocks: [
                  {
                     highlightType:
                        waProto.AIRichResponseCodeMetadata.AIRichResponseCodeHighlightType
                           .AI_RICH_RESPONSE_CODE_HIGHLIGHT_DEFAULT,
                     codeContent: section.code.code
                  }
               ]
            }
         }
      ]
   }
   if ('table' in section) {
      return [
         {
            messageType: waProto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_TABLE,
            tableMetadata: {
               title: section.table.title,
               rows: [
                  { items: section.table.headers, isHeading: true },
                  ...section.table.rows.map(items => ({ items }))
               ]
            }
         }
      ]
   }
   if ('reels' in section) {
      return [
         {
            messageType: waProto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_CONTENT_ITEMS,
            contentItemsMetadata: {
               contentType:
                  waProto.AIRichResponseContentItemsMetadata.ContentType.CAROUSEL,
               itemsMetadata: section.reels.map(reel => ({
                  reelItem: {
                     title: reel.creator,
                     profileIconUrl: reel.avatar,
                     thumbnailUrl: reel.thumbnail,
                     videoUrl: reel.url
                  }
               }))
            }
         }
      ]
   }
   if ('posts' in section) {
      return section.posts.flatMap(post => [
         image(
            post.url,
            post.thumbnail,
            [post.username, post.verified ? '✓' : '', post.caption].filter(Boolean).join(' '),
            post.url
         )
      ])
   }
   const products = Array.isArray(section.products) ? section.products : [section.products]
   return products.flatMap(product => [
      ...(product.image ? [image(product.url, product.image, product.title, product.url)] : []),
      text(
         [
            product.title,
            [product.brand, product.sale_price ?? product.price].filter(Boolean).join(' · '),
            product.url
         ]
            .filter(Boolean)
            .join('\n')
      )
   ])
}

/**
 * Send a rich ("meta") message built from sections: text, code, table, muted
 * text, suggestions, sources, reels, posts and products.
 */
export function sendMetaMsg(
   sock: WASocket,
   chat: string,
   sections: MetaSection[],
   m?: QuotedLike,
   options: MetaOptions = {}
): Promise<WAMessage> {
   const submessages: SubMessage[] = []
   if (options.title) submessages.push(text(options.title))
   for (const section of sections) submessages.push(...toSubMessages(section))
   return relayContent(
      sock,
      chat,
      {
         richResponseMessage: {
            messageType: waProto.AIRichResponseMessageType.AI_RICH_RESPONSE_TYPE_STANDARD,
            submessages,
            ...(options.mentions?.length
               ? { contextInfo: { mentionedJid: options.mentions } }
               : {})
         }
      },
      m
   )
}
