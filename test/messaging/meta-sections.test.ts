import { proto, type WASocket } from 'baileys'
import { describe, expect, it, vi } from 'vitest'
import { sendMetaMsg } from '../../src/messaging/meta.js'

const JID = '628123@s.whatsapp.net'

function fakeSocket() {
   const relayed: { jid: string; message: any; options: any }[] = []
   const sock = {
      user: { id: '628111:1@s.whatsapp.net' },
      sendMessage: vi.fn(),
      relayMessage: vi.fn(async (jid: string, message: any, options: any) => {
         relayed.push({ jid, message, options })
         return 'ACK'
      })
   }
   return { sock: sock as unknown as WASocket, relayed }
}

function rich(relayed: { message: any }[]): any {
   return relayed[0]!.message.botForwardedMessage.message.richResponseMessage
}

function submessages(relayed: { message: any }[]): any[] {
   return rich(relayed).submessages
}

describe('sendMetaMsg sections', () => {
   it('maps title, mentions, muted, suggestions and sources', async () => {
      const { sock, relayed } = fakeSocket()
      await sendMetaMsg(
         sock,
         JID,
         [
            { muted: 'quiet text' },
            { suggestions: ['One', 'Two'] },
            {
               sources: [
                  { title: 'Docs', url: 'https://docs.example' },
                  { icon: 'https://icon', title: 'API', url: 'https://api.example' }
               ]
            }
         ],
         undefined,
         { title: 'Header', mentions: ['628999@s.whatsapp.net'] }
      )

      const message = relayed[0]!.message
      const richResponse = rich(relayed)
      expect(richResponse.contextInfo.mentionedJid).toEqual(['628999@s.whatsapp.net'])
      expect(richResponse.submessages.map((sub: any) => sub.messageText)).toEqual([
         'Header',
         'quiet text',
         'One · Two',
         'Docs: https://docs.example\nAPI: https://api.example'
      ])
      expect(
         richResponse.submessages.every(
            (sub: any) =>
               sub.messageType === proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_TEXT
         )
      ).toBe(true)
      const unified = JSON.parse(
         Buffer.from(richResponse.unifiedResponse.data).toString('utf-8')
      )
      expect(unified.response_id).toBeTruthy()
      expect(unified.sections).toHaveLength(4)
      expect(message.messageContextInfo.botMetadata.messageDisclaimerText).toBe('Header')
      expect(message.messageContextInfo.messageSecret).toBeInstanceOf(Uint8Array)
   })

   it('omits the mentions context when none are given', async () => {
      const { sock, relayed } = fakeSocket()
      await sendMetaMsg(sock, JID, [{ text: 'Hello' }])
      const context = rich(relayed).contextInfo
      expect(context.mentionedJid).toBeUndefined()
      expect(context.isForwarded).toBe(true)
      expect(context.forwardedAiBotMessageInfo).toEqual({ botJid: '0@bot' })
   })

   it('maps posts to inline images with metadata', async () => {
      const { sock, relayed } = fakeSocket()
      await sendMetaMsg(sock, JID, [
         {
            posts: [
               {
                  username: 'alice',
                  verified: true,
                  caption: 'hello',
                  url: 'https://post.example/1',
                  thumbnail: 'https://thumb.example/1'
               },
               { thumbnail: 'https://thumb.example/2' }
            ]
         }
      ])

      const subs = submessages(relayed)
      expect(subs).toHaveLength(2)
      expect(subs[0]).toEqual({
         messageType: proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_INLINE_IMAGE,
         imageMetadata: {
            imageUrl: {
               imagePreviewUrl: 'https://thumb.example/1',
               imageHighResUrl: 'https://thumb.example/1',
               sourceUrl: 'https://post.example/1'
            },
            imageText: 'alice ✓ hello',
            tapLinkUrl: 'https://post.example/1'
         }
      })
      expect(subs[1].messageType).toBe(
         proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_INLINE_IMAGE
      )
      expect(subs[1].imageMetadata.imageUrl).toEqual({
         imagePreviewUrl: 'https://thumb.example/2',
         imageHighResUrl: 'https://thumb.example/2'
      })
      expect(subs[1].imageMetadata.imageText).toBe('')
      expect(subs[1].imageMetadata.tapLinkUrl).toBeUndefined()
   })

   it('maps a single product with an image', async () => {
      const { sock, relayed } = fakeSocket()
      await sendMetaMsg(sock, JID, [
         {
            products: {
               title: 'Shoe',
               image: 'https://img.example/shoe',
               brand: 'Acme',
               sale_price: '$10',
               price: '$20',
               url: 'https://shop.example/shoe'
            }
         }
      ])

      const subs = submessages(relayed)
      expect(subs).toHaveLength(2)
      expect(subs[0]).toEqual({
         messageType: proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_INLINE_IMAGE,
         imageMetadata: {
            imageUrl: {
               imagePreviewUrl: 'https://img.example/shoe',
               imageHighResUrl: 'https://img.example/shoe',
               sourceUrl: 'https://shop.example/shoe'
            },
            imageText: 'Shoe',
            tapLinkUrl: 'https://shop.example/shoe'
         }
      })
      expect(subs[1]).toEqual({
         messageType: proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_TEXT,
         messageText: 'Shoe\nAcme · $10\nhttps://shop.example/shoe'
      })
   })

   it('maps an array of products, skipping images when missing', async () => {
      const { sock, relayed } = fakeSocket()
      await sendMetaMsg(sock, JID, [
         {
            products: [
               { title: 'Hat', image: 'https://img.example/hat', price: '$5' },
               { title: 'Socks', brand: 'Acme', price: '$3' }
            ]
         }
      ])

      const subs = submessages(relayed)
      expect(subs).toHaveLength(3)
      expect(subs[0].imageMetadata).toMatchObject({
         imageUrl: {
            imagePreviewUrl: 'https://img.example/hat',
            imageHighResUrl: 'https://img.example/hat'
         },
         imageText: 'Hat'
      })
      expect(subs[0].imageMetadata.imageUrl.sourceUrl).toBeUndefined()
      expect(subs[0].imageMetadata.tapLinkUrl).toBeUndefined()
      expect(subs[1].messageText).toBe('Hat\n$5')
      expect(subs[2].messageText).toBe('Socks\nAcme · $3')
   })

   it('defaults the code language when omitted', async () => {
      const { sock, relayed } = fakeSocket()
      await sendMetaMsg(sock, JID, [{ code: { code: 'const x = 1' } }])

      const sub = submessages(relayed)[0]
      expect(sub.messageType).toBe(proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_CODE)
      expect(sub.codeMetadata.codeLanguage).toBe('')
      expect(sub.codeMetadata.codeBlocks[0].codeContent).toBe('const x = 1')
   })

   it('maps reels to carousel content items', async () => {
      const { sock, relayed } = fakeSocket()
      await sendMetaMsg(sock, JID, [
         {
            reels: [
               {
                  creator: 'Neoxr',
                  avatar: 'https://avatar',
                  thumbnail: 'https://thumb',
                  url: 'https://video'
               }
            ]
         }
      ])

      const subs = submessages(relayed)
      expect(subs[0]).toEqual({
         messageType: proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_CONTENT_ITEMS,
         contentItemsMetadata: {
            contentType: proto.AIRichResponseContentItemsMetadata.ContentType.CAROUSEL,
            itemsMetadata: [
               {
                  reelItem: {
                     title: 'Neoxr',
                     profileIconUrl: 'https://avatar',
                     thumbnailUrl: 'https://thumb',
                     videoUrl: 'https://video'
                  }
               }
            ]
         }
      })
   })
})
