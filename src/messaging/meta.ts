import { randomBytes, randomUUID } from 'node:crypto'
import type { proto, WAMessage, WASocket } from 'baileys'
import { proto as waProto } from 'baileys'
import { type QuotedLike, quotedOf } from './quote.js'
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
   | { code: { language?: string; code: string } }
   | { table: { title?: string; headers: string[]; rows: string[][] } }
   | { muted: string }
   | { suggestions: string[] }
   | { sources: { icon?: string; title: string; url: string }[] }
   | { reels: MetaReel[] }
   | { posts: MetaPost[] }
   | { products: MetaProduct | MetaProduct[] }

export interface MetaOptions {
   title?: string
   mentions?: string[]
}

type SubMessage = proto.IAIRichResponseSubMessage
type Layout = Record<string, unknown>

interface SectionOutput {
   submessages: SubMessage[]
   layouts: Layout[]
}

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

function layout(name: 'Single' | 'HScroll' | 'ActionRow', data: unknown): Layout {
   return {
      view_model: {
         ...(Array.isArray(data) ? { primitives: data } : { primitive: data }),
         __typename: `GenAI${name}LayoutViewModel`
      }
   }
}

function toSection(section: MetaSection): SectionOutput {
   if ('text' in section) {
      return {
         submessages: [text(section.text)],
         layouts: [
            layout('Single', { text: section.text, __typename: 'GenAIMarkdownTextUXPrimitive' })
         ]
      }
   }
   if ('muted' in section) {
      return {
         submessages: [text(section.muted)],
         layouts: [
            layout('Single', { text: section.muted, __typename: 'GenAIMetadataTextPrimitive' })
         ]
      }
   }
   if ('suggestions' in section) {
      return {
         submessages: [text(section.suggestions.join(' · '))],
         layouts: [
            layout(
               'HScroll',
               section.suggestions.map((suggestion) => ({
                  prompt_text: suggestion,
                  prompt_type: 'SUGGESTED_PROMPT',
                  __typename: 'GenAIFollowUpSuggestionPillPrimitive'
               }))
            )
         ]
      }
   }
   if ('sources' in section) {
      return {
         submessages: [
            text(section.sources.map((source) => `${source.title}: ${source.url}`).join('\n'))
         ],
         layouts: [
            layout('Single', {
               sources: section.sources.map((source) => ({
                  source_type: 'THIRD_PARTY',
                  source_display_name: source.title,
                  source_subtitle: 'AI',
                  source_url: source.url,
                  favicon: {
                     url: source.icon ?? '',
                     mime_type: 'image/jpeg',
                     width: 16,
                     height: 16
                  }
               })),
               __typename: 'GenAISearchResultPrimitive'
            })
         ]
      }
   }
   if ('code' in section) {
      return {
         submessages: [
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
         ],
         layouts: [
            layout('Single', {
               language: section.code.language ?? '',
               code_blocks: [{ content: section.code.code, type: 'DEFAULT' }],
               __typename: 'GenAICodeUXPrimitive'
            })
         ]
      }
   }
   if ('table' in section) {
      return {
         submessages: [
            {
               messageType: waProto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_TABLE,
               tableMetadata: {
                  title: section.table.title,
                  rows: [
                     { items: section.table.headers, isHeading: true },
                     ...section.table.rows.map((items) => ({ items }))
                  ]
               }
            }
         ],
         layouts: [
            layout('Single', {
               rows: [
                  { is_header: true, cells: section.table.headers },
                  ...section.table.rows.map((cells) => ({ is_header: false, cells }))
               ],
               __typename: 'GenATableUXPrimitive'
            })
         ]
      }
   }
   if ('reels' in section) {
      return {
         submessages: [
            {
               messageType: waProto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_CONTENT_ITEMS,
               contentItemsMetadata: {
                  contentType: waProto.AIRichResponseContentItemsMetadata.ContentType.CAROUSEL,
                  itemsMetadata: section.reels.map((reel) => ({
                     reelItem: {
                        title: reel.creator,
                        profileIconUrl: reel.avatar,
                        thumbnailUrl: reel.thumbnail,
                        videoUrl: reel.url
                     }
                  }))
               }
            }
         ],
         layouts: [
            layout(
               'HScroll',
               section.reels.map((reel) => ({
                  reels_url: reel.url ?? '',
                  thumbnail_url: reel.thumbnail,
                  creator: reel.creator ?? '',
                  avatar_url: reel.avatar ?? '',
                  reels_title: reel.creator ?? '',
                  likes_count: 0,
                  shares_count: 0,
                  view_count: 0,
                  reel_source: reel.source ?? 'IG',
                  is_verified: Boolean(reel.verified),
                  __typename: 'GenAIReelPrimitive'
               }))
            )
         ]
      }
   }
   if ('posts' in section) {
      return {
         submessages: section.posts.map((post) =>
            image(
               post.url,
               post.thumbnail,
               [post.username, post.verified ? '✓' : '', post.caption].filter(Boolean).join(' '),
               post.url
            )
         ),
         layouts: [
            layout(
               'HScroll',
               section.posts.map((post) => ({
                  title: '',
                  subtitle: '',
                  username: post.username ?? '',
                  profile_picture_url: post.avatar ?? '',
                  is_verified: Boolean(post.verified),
                  thumbnail_url: post.thumbnail,
                  post_caption: post.caption ?? '',
                  likes_count: 0,
                  comments_count: 0,
                  shares_count: 0,
                  post_url: post.url ?? '',
                  post_deeplink: '',
                  source_app: post.source ?? 'INSTAGRAM',
                  footer_label: '',
                  footer_icon: '',
                  is_carousel: section.posts.length > 1,
                  orientation: 'LANDSCAPE',
                  post_type: post.post_type ?? 'VIDEO',
                  __typename: 'GenAIPostPrimitive'
               }))
            )
         ]
      }
   }
   const products = Array.isArray(section.products) ? section.products : [section.products]
   return {
      submessages: products.flatMap((product) => [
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
      ]),
      layouts: [
         layout(
            products.length > 1 ? 'HScroll' : 'Single',
            products.map((product) => ({
               title: product.title,
               brand: product.brand ?? '',
               price: product.price ?? '',
               sale_price: product.sale_price ?? '',
               product_url: product.url ?? '',
               image: { url: product.image ?? '' },
               additional_images: [],
               __typename: 'GenAIProductItemCardPrimitive'
            }))
         )
      ]
   }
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
   const layouts: Layout[] = []
   if (options.title) {
      submessages.push(text(options.title))
      layouts.push(layout('Single', { text: `# ${options.title}`, __typename: 'FOATextPrimitive' }))
   }
   for (const section of sections) {
      const output = toSection(section)
      submessages.push(...output.submessages)
      layouts.push(...output.layouts)
   }

   const quoted = quotedOf(m)
   const contextInfo: proto.IContextInfo = {
      forwardingScore: 1,
      isForwarded: true,
      forwardedAiBotMessageInfo: { botJid: '0@bot' },
      forwardOrigin: waProto.ContextInfo.ForwardOrigin.META_AI,
      ...(quoted
         ? {
              stanzaId: quoted.key.id ?? undefined,
              participant:
                 quoted.participant ?? quoted.key.participant ?? quoted.key.remoteJid ?? undefined,
              quotedType: 0,
              quotedMessage: quoted.message ?? undefined
           }
         : {}),
      ...(options.mentions?.length ? { mentionedJid: options.mentions } : {})
   }

   const content: proto.IMessage = {
      messageContextInfo: {
         deviceListMetadata: {},
         deviceListMetadataVersion: 2,
         botMetadata: {
            messageDisclaimerText: options.title ?? '',
            richResponseSourcesMetadata: { sources: [] }
         },
         messageSecret: randomBytes(32),
         limitSharingV2: {
            sharingLimited: true,
            trigger: waProto.LimitSharing.TriggerType.CHAT_SETTING,
            limitSharingSettingTimestamp: Date.now(),
            initiatedByMe: false
         }
      },
      botForwardedMessage: {
         message: {
            richResponseMessage: {
               messageType: waProto.AIRichResponseMessageType.AI_RICH_RESPONSE_TYPE_STANDARD,
               submessages,
               unifiedResponse: {
                  // protobuf encodes bytes; the reference passes base64, which decodes to these JSON bytes
                  data: Buffer.from(
                     JSON.stringify({ response_id: randomUUID(), sections: layouts })
                  )
               },
               contextInfo
            }
         }
      }
   }

   return relayContent(sock, chat, content)
}
