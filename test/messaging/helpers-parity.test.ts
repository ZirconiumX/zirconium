import { describe, expect, it, vi } from 'vitest'
import { proto, type WAMessage, type WASocket } from 'baileys'
import { sendContact } from '../../src/messaging/contact.js'
import { copyNForward } from '../../src/messaging/forward.js'
import { groupStatus } from '../../src/messaging/group.js'
import { replyButton, sendCarousel, sendIAMessage } from '../../src/messaging/interactive/index.js'
import { sendMetaMsg } from '../../src/messaging/meta.js'
import { pollResult, sendPoll } from '../../src/messaging/poll.js'
import { sendFromAI, sendMessageModifyV2 } from '../../src/messaging/text.js'

const PNG = Buffer.concat([
   Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
   Buffer.from([0x00, 0x00, 0x00, 0x0d]),
   Buffer.from('IHDR'),
   Buffer.alloc(13),
   Buffer.alloc(4)
])

const quoted = {
   key: { remoteJid: '628123@s.whatsapp.net', fromMe: false, id: 'QUOTED' },
   message: { conversation: 'previous' }
} as WAMessage

function fakeSocket() {
   const sent: { jid: string, content: any, options: any }[] = []
   const relayed: { jid: string, message: any, options: any }[] = []
   const sock = {
      user: { id: '628111:1@s.whatsapp.net' },
      sendMessage: vi.fn(async (jid: string, content: any, options: any) => {
         sent.push({ jid, content, options })
         return { key: { remoteJid: jid, id: 'SENT', fromMe: true } } as WAMessage
      }),
      relayMessage: vi.fn(async (jid: string, message: any, options: any) => {
         relayed.push({ jid, message, options })
         return 'ACK'
      })
   }
   return { sock: sock as unknown as WASocket, sent, relayed }
}

describe('poll helpers', () => {
   it('sends text polls', async () => {
      const { sock, sent } = fakeSocket()
      await sendPoll(sock, '628123@s.whatsapp.net', 'Do you like it?', { options: ['Yes', 'No'] })
      expect(sent[0]!.content.poll).toEqual({
         name: 'Do you like it?',
         values: ['Yes', 'No'],
         selectableCount: 1
      })
   })

   it('allows multiple selections', async () => {
      const { sock, sent } = fakeSocket()
      await sendPoll(sock, 'chat', 'Pick', { options: ['A', 'B'], multiselect: true })
      expect(sent[0]!.content.poll.selectableCount).toBe(2)
   })

   it('relays poll results', async () => {
      const { sock, relayed } = fakeSocket()
      await pollResult(sock, 'chat', { name: 'Demo', votes: [{ name: 'A', count: 5 }] })
      expect(relayed[0]!.message.pollResultSnapshotMessage).toEqual({
         name: 'Demo',
         pollVotes: [{ optionName: 'A', optionVoteCount: 5 }]
      })
   })
})

describe('contact and forward helpers', () => {
   it('builds contact vcards with org info', async () => {
      const { sock, sent } = fakeSocket()
      await sendContact(
         sock,
         'chat',
         [{ name: 'Wildan', number: '6285887776722', about: 'Owner' }],
         quoted,
         { org: 'Neoxr Network', website: 'https://api.neoxr.my.id', email: 'hi@neoxr.my.id' }
      )
      const vcard = sent[0]!.content.contacts.contacts[0].vcard as string
      expect(vcard).toContain('FN:Wildan')
      expect(vcard).toContain('waid=6285887776722')
      expect(vcard).toContain('ORG:Neoxr Network')
      expect(vcard).toContain('URL:https://api.neoxr.my.id')
      expect(vcard).toContain('EMAIL:hi@neoxr.my.id')
      expect(sent[0]!.options.quoted).toBe(quoted)
   })

   it('forwards messages', async () => {
      const { sock, sent } = fakeSocket()
      await copyNForward(sock, 'chat', quoted, true)
      expect(sent[0]!.content.forward).toBe(quoted)
      expect(sent[0]!.content.force).toBe(true)
   })
})

describe('interactive helpers', () => {
   it('converts raw buttons into native flow buttons', async () => {
      const { sock, sent } = fakeSocket()
      await sendIAMessage(
         sock,
         'chat',
         [
            {
               name: 'quick_reply',
               buttonParamsJson: JSON.stringify({ display_text: 'OWNER', id: '.owner' })
            },
            {
               name: 'cta_url',
               buttonParamsJson: JSON.stringify({
                  display_text: 'Rest API',
                  url: 'https://api.neoxr.my.id'
               })
            }
         ],
         quoted,
         { header: 'Hi', content: 'Pick one', footer: 'foot' }
      )
      const interactive = sent[0]!.content.interactive
      expect(interactive.body).toBe('Pick one')
      expect(interactive.footer).toBe('foot')
      expect(interactive.header).toEqual({ title: 'Hi' })
      expect(interactive.nativeFlow.buttons[0]).toEqual({
         type: 'quick_reply',
         id: '.owner',
         text: 'OWNER'
      })
      expect(interactive.nativeFlow.buttons[1]).toMatchObject({
         type: 'cta_url',
         url: 'https://api.neoxr.my.id'
      })
      expect(sent[0]!.options.quoted).toBe(quoted)
   })

  it('adds a selectable list when multiple is set', async () => {
      const { sock, sent } = fakeSocket()
      await sendIAMessage(
         sock,
         'chat',
         [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Owner', id: '.owner' }) }],
         undefined,
         { multiple: { list_title: 'Menu', button_title: 'Tap!' } }
      )
      const buttons = sent[0]!.content.interactive.nativeFlow.buttons
      const select = buttons.at(-1)
      expect(select).toMatchObject({ type: 'single_select', title: 'Tap!' })
      expect(select.sections[0].title).toBe('Menu')
      expect(select.sections[0].rows[0]).toMatchObject({ id: '.owner', title: 'Owner' })
   })

   it('builds legacy reply buttons', async () => {
      const { sock, sent } = fakeSocket()
      await replyButton(
         sock,
         'chat',
         [
            { text: 'Runtime', command: '.runtime' },
            { text: 'Statistic', command: '.stat' }
         ],
         quoted,
         { text: 'Hi', footer: '© neoxr' }
      )
      const replyButtons = sent[0]!.content.replyButtons
      expect(replyButtons.body).toBe('Hi')
      expect(replyButtons.footer).toBe('© neoxr')
      expect(replyButtons.buttons[0]).toMatchObject({
         buttonId: '.runtime',
         buttonText: { displayText: 'Runtime' }
      })
   })

   it('builds carousels', async () => {
      const { sock, sent } = fakeSocket()
      await sendCarousel(
         sock,
         'chat',
         [
            {
               header: { imageMessage: PNG },
               body: { text: 'Card body' },
               nativeFlowMessage: {
                  buttons: [
                     {
                        name: 'cta_url',
                        buttonParamsJson: JSON.stringify({
                           display_text: 'Open',
                           url: 'https://api.neoxr.eu'
                        })
                     }
                  ]
               }
            }
         ],
         quoted,
         { content: 'Hi!' }
      )
      const interactive = sent[0]!.content.interactive
      expect(interactive.body).toBe('Hi!')
      expect(interactive.carousel.cards[0].header.image).toBe(PNG)
      expect(interactive.carousel.cards[0].body).toBe('Card body')
      expect(interactive.carousel.cards[0].buttons[0]).toMatchObject({ type: 'cta_url' })
   })
})

describe('group status', () => {
   it('sends styled text posts', async () => {
      const { sock, relayed } = fakeSocket()
      await groupStatus(sock, '123@g.us', {
         text: 'Hi!',
         background: '#FF0000',
         color: '#222222'
      })
      const inner = relayed[0]!.message.groupStatusMessageV2.message
      expect(inner.extendedTextMessage.text).toBe('Hi!')
      expect(inner.extendedTextMessage.backgroundArgb).toBe(0xffff0000)
      expect(inner.extendedTextMessage.textArgb).toBe(0xff222222)
      expect(relayed[0]!.options.groupStatus).toBe(true)
   })

   it('sends media posts', async () => {
      const { sock, sent } = fakeSocket()
      await groupStatus(sock, '123@g.us', { media: PNG, caption: 'pic' })
      expect(sent[0]!.content.image).toBe(PNG)
      expect(sent[0]!.options.groupStatus).toBe(true)
   })
})

describe('meta messages', () => {
   it('maps sections into rich response submessages', async () => {
      const { sock, relayed } = fakeSocket()
      await sendMetaMsg(
         sock,
         'chat',
         [
            { text: 'Hello' },
            { code: { language: 'javascript', code: 'const x = 1' } },
            { table: { title: 'Data', headers: ['A', 'B'], rows: [['1', '2']] } },
            {
               reels: [
                  {
                     creator: 'Neoxr',
                     thumbnail: 'https://img/thumb.jpg',
                     url: 'https://video'
                  }
               ]
            }
         ],
         quoted,
         { title: 'Title' }
      )
      const rich = relayed[0]!.message.richResponseMessage
      expect(rich.messageType).toBe(
         proto.AIRichResponseMessageType.AI_RICH_RESPONSE_TYPE_STANDARD
      )
      const types = rich.submessages.map((sub: any) => sub.messageType)
      expect(types).toContain(proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_TEXT)
      expect(types).toContain(proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_CODE)
      expect(types).toContain(proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_TABLE)
      expect(types).toContain(proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_CONTENT_ITEMS)

      const table = rich.submessages.find(
         (sub: any) => sub.messageType === proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_TABLE
      )
      expect(table.tableMetadata.rows[0]).toEqual({ items: ['A', 'B'], isHeading: true })

      const items = rich.submessages.find(
         (sub: any) =>
            sub.messageType === proto.AIRichResponseSubMessageType.AI_RICH_RESPONSE_CONTENT_ITEMS
      )
      expect(items.contentItemsMetadata.itemsMetadata[0].reelItem).toMatchObject({
         title: 'Neoxr',
         thumbnailUrl: 'https://img/thumb.jpg',
         videoUrl: 'https://video'
      })
   })
})

describe('text parity helpers', () => {
   it('quotes a fake message with sendMessageModifyV2', async () => {
      const { sock, sent } = fakeSocket()
      await sendMessageModifyV2(sock, 'chat', 'Test!', '© neoxr-bot', {
         title: 'T',
         url: 'https://x'
      })
      const options = sent[0]!.options
      expect(options.quoted.key.fromMe).toBe(true)
      expect(options.quoted.message.conversation).toBe('© neoxr-bot')
   })

   it('adds AI bot metadata with sendFromAI', async () => {
      const { sock, relayed } = fakeSocket()
      await sendFromAI(sock, 'chat', 'Hi!', quoted)
      const message = relayed[0]!.message
      expect(message.extendedTextMessage.text).toBe('Hi!')
      expect(message.messageContextInfo.botMetadata.invokerJid).toBe(
         '628111:1@s.whatsapp.net'
      )
   })
})
