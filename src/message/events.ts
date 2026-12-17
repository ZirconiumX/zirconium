import { isJidGroup, isJidStatusBroadcast, proto, type WAMessageKey } from 'baileys'
import type { Client } from '../core/client.js'
import type { GroupContext, MessageDeleteContext } from '../types/events.js'
import { serializeMessage } from './serialize.js'

const GROUP_ACTIONS = {
   add: 'group.add',
   remove: 'group.remove',
   promote: 'group.promote',
   demote: 'group.demote'
} as const

function deleteContext(key: WAMessageKey): MessageDeleteContext {
   const chat = key.remoteJid ?? ''
   return {
      key,
      chat,
      sender: key.participant ?? chat,
      fromMe: Boolean(key.fromMe),
      isGroup: Boolean(isJidGroup(chat))
   }
}

/**
 * Wire Baileys raw events into Zirconium's semantic events.
 */
export function attachEvents(client: Client): void {
   const sock = client.sock
   if (!sock) return

   const serializeOptions = {
      bot: client.options.bot,
      bypassDisappearing: client.options.bypass_disappearing,
      logger: client.logger
   }

   sock.ev.on('messages.upsert', ({ messages, type }) => {
      if (type !== 'notify') return
      for (const message of messages) {
         const context = serializeMessage(sock, message, serializeOptions)
         if (!context) continue
         if (isJidStatusBroadcast(context.chat)) client.emit('stories', context)
         else client.emit('message', context)
      }
   })

   sock.ev.on('messages.update', (updates) => {
      for (const { key, update } of updates) {
         const protocol = update.message?.protocolMessage
         if (protocol?.type === proto.Message.ProtocolMessage.Type.REVOKE) {
            client.emit('message.delete', deleteContext(protocol.key ?? key))
         } else if (update.messageStubType === proto.WebMessageInfo.StubType.REVOKE) {
            client.emit('message.delete', deleteContext(key))
         }
         if (update.pollUpdates?.length) {
            client.emit('poll', {
               key,
               chat: key.remoteJid ?? '',
               sender: key.participant ?? key.remoteJid ?? '',
               updates: update.pollUpdates
            })
         }
      }
   })

   sock.ev.on('message-receipt.update', (updates) => {
      for (const { key, receipt } of updates) client.emit('message.receipt', { key, receipt })
   })

   sock.ev.on('group-participants.update', ({ id, author, participants, action }) => {
      const event = GROUP_ACTIONS[action as keyof typeof GROUP_ACTIONS]
      if (!event) return
      const context: GroupContext = { chat: id, author, participants }
      client.emit(event, context)
   })

   sock.ev.on('group.join-request', (request) => {
      client.emit('group.request', {
         chat: request.id,
         author: request.author,
         participant: request.participant,
         action: request.action,
         method: request.method
      })
   })

   sock.ev.on('call', (calls) => {
      for (const call of calls) client.emit('caller', call)
   })

   sock.ev.on('presence.update', (update) => client.emit('presence.update', update))

   sock.ev.on('lid-mapping.update', (mapping) => client.emit('lid-mapping', mapping))
}
