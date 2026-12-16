import { pino, type Logger } from 'pino'
import {
   areJidsSameUser,
   getContentType,
   isJidBroadcast,
   isJidGroup,
   isJidStatusBroadcast,
   normalizeMessageContent,
   unwrapDeviceSentMessage,
   type proto,
   type WAMessage,
   type WASocket
} from 'baileys'
import { ZirconiumError } from './errors.js'
import type { MediaKind, MessageContext, ReplyOptions } from './types/message.js'

type ContentRecord = Record<string, any>

const silentLogger = pino({ level: 'silent' })

const MEDIA: Record<string, MediaKind> = {
   imageMessage: 'image',
   videoMessage: 'video',
   ptvMessage: 'video',
   audioMessage: 'audio',
   documentMessage: 'document',
   stickerMessage: 'sticker'
}

export interface SerializeOptions {
   /** Returns true when a JID belongs to a bot account. */
   bot?: (id: string) => boolean
   /** Send non-disappearing messages even in disappearing chats. */
   bypassDisappearing?: boolean
   logger?: Logger
}

function toNumber(value: unknown): number {
   if (typeof value === 'number') return value
   if (typeof value === 'bigint') return Number(value)
   if (value && typeof (value as { toNumber?: () => number }).toNumber === 'function') {
      return (value as { toNumber: () => number }).toNumber()
   }
   return Number(value ?? 0)
}

function optionalNumber(value: unknown): number | undefined {
   if (value === undefined || value === null) return undefined
   const result = toNumber(value)
   return Number.isFinite(result) ? result : undefined
}

function extractText(content: ContentRecord, mtype: string): string {
   const msg = (content[mtype] ?? {}) as ContentRecord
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

function extractBody(msg: ContentRecord, text: string): string {
   return (
      text ||
      msg.selectedButtonId ||
      msg.singleSelectReply?.selectedRowId ||
      msg.selectedId ||
      msg.nativeFlowResponseMessage?.paramsJson ||
      ''
   )
}

function extractPoll(msg: ContentRecord): MessageContext['poll'] {
   const options = (msg.options ?? [])
      .map((option: any) => (typeof option === 'string' ? option : option?.optionName ?? ''))
      .filter(Boolean)
   return {
      name: msg.name ?? '',
      options,
      multiselect: Number(msg.selectableOptionsCount ?? 0) > 1
   }
}

/**
 * Normalize a raw Baileys message into a MessageContext.
 * Returns null for empty or purely system messages.
 */
export function serializeMessage(
   sock: WASocket,
   message: WAMessage,
   options: SerializeOptions = {},
   depth = 0
): MessageContext | null {
   if (!message.message) return null
   const normalized = normalizeMessageContent(message.message)
   if (!normalized) return null
   const content = unwrapDeviceSentMessage(normalized) as ContentRecord
   const mtype = getContentType(content as proto.IMessage)
   if (!mtype) return null
   if (
      mtype === 'protocolMessage' ||
      mtype === 'senderKeyDistributionMessage' ||
      mtype === 'messageContextInfo'
   ) {
      return null
   }

   const raw = content[mtype]
   const msg: ContentRecord = raw && typeof raw === 'object' ? (raw as ContentRecord) : {}
   const key = message.key
   const chat = key.remoteJid ?? ''
   const sender = key.participant ?? chat
   const isGroup = Boolean(isJidGroup(chat))
   const contextInfo = (msg.contextInfo ?? {}) as proto.IContextInfo
   const text = extractText(content, mtype)
   const mentionedJid = (contextInfo.mentionedJid ?? []).filter(
      (jid): jid is string => typeof jid === 'string'
   )
   const media = MEDIA[mtype]
   const fileLength = media ? optionalNumber(msg.fileLength) : undefined
   const poll = mtype.startsWith('pollCreationMessage') ? extractPoll(msg) : undefined

   let quoted: MessageContext | null = null
   if (depth === 0 && contextInfo.quotedMessage && contextInfo.stanzaId) {
      quoted = serializeMessage(
         sock,
         {
            key: {
               remoteJid: contextInfo.remoteJid ?? chat,
               fromMe: areJidsSameUser(contextInfo.participant ?? '', sock.user?.id ?? ''),
               id: contextInfo.stanzaId,
               participant: contextInfo.participant
            },
            message: contextInfo.quotedMessage as proto.IMessage,
            messageTimestamp: message.messageTimestamp
         },
         options,
         depth + 1
      )
   }

   const context: MessageContext = {
      key,
      id: key.id ?? '',
      chat,
      sender,
      fromMe: Boolean(key.fromMe),
      isGroup,
      isBot: options.bot ? Boolean(options.bot(sender)) : false,
      broadcast: Boolean(isJidBroadcast(chat) || isJidStatusBroadcast(chat)),
      pushName: message.pushName ?? '',
      messageTimestamp: toNumber(message.messageTimestamp),
      message,
      msg,
      mtype,
      text,
      body: extractBody(msg, text),
      mentionedJid,
      quoted,
      ...(media ? { isMedia: true, media } : {}),
      ...(msg.mimetype ? { mimetype: msg.mimetype } : {}),
      ...(fileLength !== undefined ? { fileLength } : {}),
      ...(mtype === 'audioMessage' ? { isAudio: true, ptt: Boolean(msg.ptt) } : {}),
      ...(mtype === 'stickerMessage'
         ? { isSticker: true, isAnimatedSticker: Boolean(msg.isAnimated) }
         : {}),
      ...(poll ? { poll } : {}),
      reply: (replyText, replyOptions) =>
         sendReply(sock, chat, message, replyText, replyOptions, options),
      react: async emoji => {
         await sock.sendMessage(chat, { react: { text: emoji, key } })
      },
      download: () => downloadMedia(sock, message, Boolean(media), options)
   }

   return context
}

function sendReply(
   sock: WASocket,
   chat: string,
   message: WAMessage,
   text: string,
   replyOptions: ReplyOptions | undefined,
   options: SerializeOptions
): Promise<WAMessage | undefined> {
   const ephemeralExpiration =
      replyOptions?.ephemeralExpiration ?? (options.bypassDisappearing ? 0 : undefined)
   return sock.sendMessage(chat, { text }, {
      quoted: replyOptions?.quoted ?? message,
      ...(replyOptions?.mentions ? { mentions: replyOptions.mentions } : {}),
      ...(ephemeralExpiration !== undefined ? { ephemeralExpiration } : {})
   })
}

async function downloadMedia(
   sock: WASocket,
   message: WAMessage,
   isMedia: boolean,
   options: SerializeOptions
): Promise<Buffer> {
   if (!isMedia) {
      throw new ZirconiumError('This message has no downloadable media.', 'UNSUPPORTED_MEDIA')
   }
   return sock.downloadMediaMessage(message, 'buffer', {}, {
      reuploadRequest: sock.updateMediaMessage,
      logger: options.logger ?? silentLogger
   })
}
