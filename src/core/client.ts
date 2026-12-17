import { EventEmitter } from 'node:events'
import { existsSync, watch, type FSWatcher } from 'node:fs'
import type { Logger } from 'pino'
import type {
   Contact,
   LIDMapping,
   WACallEvent,
   WAMessage,
   WAMessageKey,
   WASocket
} from 'baileys'
import { attachEvents } from '../message/events.js'
import { sendContact as sendContactHelper, type ContactInfo, type OrgInfo } from '../messaging/contact.js'
import { copyNForward as copyNForwardHelper } from '../messaging/forward.js'
import { groupStatus as groupStatusHelper, type GroupStatusContent, type GroupStatusOptions } from '../messaging/group.js'
import {
   replyButton as replyButtonHelper,
   sendCarousel as sendCarouselHelper,
   sendIAMessage as sendIAMessageHelper,
   type CarouselCard,
   type IAMessageOptions,
   type RawButton,
   type ReplyButtonOptions
} from '../messaging/interactive/index.js'
import {
   sendAlbumMessage as sendAlbumMessageHelper,
   sendFile as sendFileHelper,
   sendPtv as sendPtvHelper,
   type AlbumItem,
   type SendFileOptions
} from '../messaging/media/index.js'
import { sendMetaMsg as sendMetaMsgHelper, type MetaOptions, type MetaSection } from '../messaging/meta.js'
import {
   pollResult as pollResultHelper,
   sendPoll as sendPollHelper,
   type PollOptions,
   type PollResult
} from '../messaging/poll.js'
import type { QuotedLike } from '../messaging/quote.js'
import { sendSticker as sendStickerHelper, type SendStickerOptions } from '../messaging/sticker.js'
import {
   reply as replyHelper,
   sendFromAI as sendFromAIHelper,
   sendMessageModify as sendMessageModifyHelper,
   sendMessageModifyV2 as sendMessageModifyV2Helper,
   sendMessageVerify as sendMessageVerifyHelper,
   sendProgress as sendProgressHelper,
   sendReact as sendReactHelper,
   type ModifyOptions,
   type ProgressOptions,
   type TextOptions
} from '../messaging/text.js'
import { executePlugins, type LimitStore } from '../plugins/executor.js'
import { loadPlugins } from '../plugins/loader.js'
import { PluginRegistry } from '../plugins/registry.js'
import type {
   GroupContext,
   GroupRequestContext,
   MessageDeleteContext,
   MessageReceiptContext,
   PollUpdateContext,
   PresenceUpdateContext
} from '../types/events.js'
import type { MessageContext } from '../types/message.js'
import type { ConnectionOpts } from '../types/options.js'
import { Config } from './config.js'
import { Connection, type ClientSocketOptions } from './connection.js'

export type { ClientSocketOptions } from './connection.js'

export interface ClientEvents {
   connect: []
   pairing: [code: string]
   qr: [qr: string]
   ready: []
   error: [error: Error]
   stories: [ctx: MessageContext]
   message: [ctx: MessageContext]
   'message.delete': [ctx: MessageDeleteContext]
   'message.receipt': [ctx: MessageReceiptContext]
   'group.add': [ctx: GroupContext]
   'group.remove': [ctx: GroupContext]
   'group.promote': [ctx: GroupContext]
   'group.demote': [ctx: GroupContext]
   'group.request': [ctx: GroupRequestContext]
   caller: [ctx: WACallEvent]
   poll: [ctx: PollUpdateContext]
   'presence.update': [ctx: PresenceUpdateContext]
   'lid-mapping': [ctx: LIDMapping]
}

export class Client extends EventEmitter {
   readonly options: ConnectionOpts
   readonly socketOptions: ClientSocketOptions
   readonly connection: Connection
   readonly setting: Record<string, unknown>
   readonly context: Record<string, unknown> = {}
   readonly plugins = new PluginRegistry()
   /** Optional limit backend used by plugins with `limit`. */
   limits?: LimitStore

   private pluginWatcher?: FSWatcher
   private pluginReloadTimer?: NodeJS.Timeout

   constructor(options: ConnectionOpts, socketOptions: ClientSocketOptions = {}) {
      super()
      this.options = options
      this.socketOptions = socketOptions
      this.setting = options.setting ?? {}
      this.connection = new Connection(options, socketOptions)
      this.forward()
      this.on('message', context => {
         void executePlugins(context, {
            client: this,
            registry: this.plugins,
            prefixes: this.options.prefixes,
            owner: Config.owner,
            limits: this.limits
         }).catch(error => this.reportError(error))
      })
      void this.loadPlugins().catch(error => this.reportError(error))
      void this.connect().catch(error => this.reportError(error))
   }

   get sock(): WASocket | undefined {
      return this.connection.sock
   }

   get user(): Contact | undefined {
      return this.connection.user
   }

   get ready(): boolean {
      return this.connection.ready
   }

   get logger(): Logger {
      return this.connection.logger
   }

   /**
    * Raw Baileys socket. Throws when the client is not connected yet.
    */
   get socket(): WASocket {
      return this.connection.socket
   }

   /**
    * Raw Baileys event emitter.
    */
   get ev(): WASocket['ev'] {
      return this.connection.ev
   }

   /**
    * (Re)create the Baileys socket. Called automatically by the constructor.
    */
   connect(): Promise<void> {
      return this.connection.connect()
   }

   /**
    * Log out from WhatsApp and wipe the stored session.
    */
   async logout(): Promise<void> {
      this.stopPluginWatch()
      await this.connection.logout()
   }

   /**
    * Close the socket without logging out, keeping the session for later.
    */
   close(): void {
      this.stopPluginWatch()
      this.connection.close()
   }

   /**
    * Send a text message, optionally quoting another message.
    */
   reply(
      chat: string,
      text: string,
      m?: QuotedLike,
      options?: TextOptions
   ): Promise<WAMessage | undefined> {
      return replyHelper(this.socket, chat, text, m, options)
   }

   /**
    * React to a message.
    */
   sendReact(chat: string, emoji: string, key: WAMessageKey): Promise<WAMessage | undefined> {
      return sendReactHelper(this.socket, chat, emoji, key)
   }

   /**
    * Animate a progress bar by editing a message, then leave the final text.
    */
   sendProgress(
      chat: string,
      text: string,
      m?: QuotedLike,
      options?: ProgressOptions
   ): Promise<void> {
      return sendProgressHelper(this.socket, chat, text, m, options)
   }

   /**
    * Send a text message with a custom link preview (title + thumbnail).
    */
   sendMessageModify(
      chat: string,
      text: string,
      m?: QuotedLike,
      options?: ModifyOptions
   ): Promise<WAMessage | undefined> {
      return sendMessageModifyHelper(this.socket, chat, text, m, options)
   }

   /**
    * Send a file: image, video, audio (optionally as voice note) or document.
    */
   sendFile(
      chat: string,
      source: string | Buffer,
      filename: string,
      caption: string,
      m?: QuotedLike,
      options?: SendFileOptions
   ): Promise<WAMessage | undefined> {
      return sendFileHelper(this.socket, chat, source, filename, caption, m, options)
   }

   /**
    * Send an album of images and/or videos.
    */
   sendAlbumMessage(
      chat: string,
      items: AlbumItem[],
      m?: QuotedLike
   ): Promise<WAMessage | undefined> {
      return sendAlbumMessageHelper(this.socket, chat, items, m)
   }

   /**
    * Send a video note (PTV).
    */
   sendPtv(
      chat: string,
      source: string | Buffer,
      m?: QuotedLike
   ): Promise<WAMessage | undefined> {
      return sendPtvHelper(this.socket, chat, source, m)
   }

   /**
    * Send an image, gif or video as a sticker.
    */
   sendSticker(
      chat: string,
      source: string | Buffer,
      m?: QuotedLike,
      options?: SendStickerOptions
   ): Promise<WAMessage | undefined> {
      return sendStickerHelper(this.socket, chat, source, m, options)
   }

   /**
    * Send a poll.
    */
   sendPoll(
      chat: string,
      name: string,
      options: PollOptions,
      m?: QuotedLike
   ): Promise<WAMessage | undefined> {
      return sendPollHelper(this.socket, chat, name, options, m)
   }

   /**
    * Send a poll result snapshot.
    */
   pollResult(chat: string, result: PollResult, m?: QuotedLike): Promise<WAMessage> {
      return pollResultHelper(this.socket, chat, result, m)
   }

   /**
    * Send one or more contact cards.
    */
   sendContact(
      chat: string,
      contacts: ContactInfo[],
      m?: QuotedLike,
      org?: OrgInfo
   ): Promise<WAMessage | undefined> {
      return sendContactHelper(this.socket, chat, contacts, m, org)
   }

   /**
    * Forward a message to another chat.
    */
   copyNForward(
      chat: string,
      m: QuotedLike,
      forceForward = false
   ): Promise<WAMessage | undefined> {
      return copyNForwardHelper(this.socket, chat, m, forceForward)
   }

   /**
    * Send an interactive message with native flow buttons.
    */
   sendIAMessage(
      chat: string,
      buttons: RawButton[],
      m?: QuotedLike,
      options?: IAMessageOptions
   ): Promise<WAMessage | undefined> {
      return sendIAMessageHelper(this.socket, chat, buttons, m, options)
   }

   /**
    * Send an interactive carousel.
    */
   sendCarousel(
      chat: string,
      cards: CarouselCard[],
      m?: QuotedLike,
      options?: { content?: string }
   ): Promise<WAMessage | undefined> {
      return sendCarouselHelper(this.socket, chat, cards, m, options)
   }

   /**
    * Send legacy reply buttons, optionally with media, document or location.
    */
   replyButton(
      chat: string,
      buttons: RawButton[],
      m?: QuotedLike,
      options?: ReplyButtonOptions
   ): Promise<WAMessage | undefined> {
      return replyButtonHelper(this.socket, chat, buttons, m, options)
   }

   /**
    * Post a group status.
    */
   groupStatus(
      chat: string,
      content: GroupStatusContent | WAMessage,
      options?: GroupStatusOptions
   ): Promise<WAMessage | undefined> {
      return groupStatusHelper(this.socket, chat, content, options)
   }

   /**
    * Send a rich ("meta") message.
    */
   sendMetaMsg(
      chat: string,
      sections: MetaSection[],
      m?: QuotedLike,
      options?: MetaOptions
   ): Promise<WAMessage> {
      return sendMetaMsgHelper(this.socket, chat, sections, m, options)
   }

   /**
    * Same as sendMessageModify, quoting a fake message.
    */
   sendMessageModifyV2(
      chat: string,
      text: string,
      quoted: QuotedLike | string,
      options?: ModifyOptions
   ): Promise<WAMessage | undefined> {
      return sendMessageModifyV2Helper(this.socket, chat, text, quoted, options)
   }

   /**
    * Send a text quoting a fake message.
    */
   sendMessageVerify(
      chat: string,
      text: string,
      fakeQuoteText: string
   ): Promise<WAMessage | undefined> {
      return sendMessageVerifyHelper(this.socket, chat, text, fakeQuoteText)
   }

   /**
    * Send a text carrying AI bot metadata (best effort).
    */
   sendFromAI(chat: string, text: string, m?: QuotedLike): Promise<WAMessage> {
      return sendFromAIHelper(this.socket, chat, text, m)
   }

   /**
    * Load (or reload) plugins from `plugsdir`.
    */
   async loadPlugins(): Promise<string[]> {
      const directory = this.options.plugsdir ?? 'plugins'
      const loaded = await loadPlugins(this.plugins, {
         directory,
         debug: this.options.debug,
         logger: this.logger
      })
      if (this.options.debug) this.watchPlugins(directory)
      return loaded
   }

   /**
    * Clear the registry and load every plugin again.
    */
   async reload(): Promise<string[]> {
      this.plugins.clear()
      return this.loadPlugins()
   }

   private forward(): void {
      this.connection.on('connect', () => {
         attachEvents(this)
         this.emit('connect')
      })
      this.connection.on('pairing', code => this.emit('pairing', code))
      this.connection.on('qr', qr => this.emit('qr', qr))
      this.connection.on('ready', () => this.emit('ready'))
      this.connection.on('error', error => {
         if (this.listenerCount('error') > 0) this.emit('error', error)
         else console.error('[zirconium]', error)
      })
   }

   private watchPlugins(directory: string): void {
      if (this.pluginWatcher || !existsSync(directory)) return
      try {
         this.pluginWatcher = watch(directory, { recursive: true }, () => {
            if (this.pluginReloadTimer) clearTimeout(this.pluginReloadTimer)
            this.pluginReloadTimer = setTimeout(() => {
               void this.reload().catch(error => this.reportError(error))
            }, 300)
         })
         this.pluginWatcher.on('error', error => this.reportError(error))
      } catch (error) {
         this.reportError(error)
      }
   }

   private stopPluginWatch(): void {
      if (this.pluginReloadTimer) clearTimeout(this.pluginReloadTimer)
      this.pluginReloadTimer = undefined
      this.pluginWatcher?.close()
      this.pluginWatcher = undefined
   }

   private reportError(error: unknown): void {
      const err = error instanceof Error ? error : new Error(String(error))
      if (this.listenerCount('error') > 0) this.emit('error', err)
      else console.error('[zirconium]', err)
   }

   override on<K extends keyof ClientEvents>(
      event: K,
      listener: (...args: ClientEvents[K]) => void
   ): this
   override on(event: string | symbol, listener: (...args: any[]) => void): this
   override on(event: string | symbol, listener: (...args: any[]) => void): this {
      return super.on(event, listener)
   }

   override emit<K extends keyof ClientEvents>(event: K, ...args: ClientEvents[K]): boolean
   override emit(event: string | symbol, ...args: any[]): boolean
   override emit(event: string | symbol, ...args: any[]): boolean {
      return super.emit(event, ...args)
   }
}
