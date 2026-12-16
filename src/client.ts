import { EventEmitter } from 'node:events'
import { existsSync, watch, type FSWatcher } from 'node:fs'
import { pino, type Logger } from 'pino'
import type {
   Contact,
   ConnectionState,
   LIDMapping,
   UserFacingSocketConfig,
   WABrowserDescription,
   WACallEvent,
   WAMessage,
   WAMessageKey,
   WASocket
} from 'baileys'
import { Config } from './config.js'
import { resolveEngine } from './engine.js'
import { ZirconiumError } from './errors.js'
import { attachEvents } from './events.js'
import { sendContact as sendContactHelper, type ContactInfo, type OrgInfo } from './helpers/contact.js'
import { copyNForward as copyNForwardHelper } from './helpers/forward.js'
import { groupStatus as groupStatusHelper, type GroupStatusContent, type GroupStatusOptions } from './helpers/group.js'
import {
   replyButton as replyButtonHelper,
   sendCarousel as sendCarouselHelper,
   sendIAMessage as sendIAMessageHelper,
   type CarouselCard,
   type IAMessageOptions,
   type RawButton,
   type ReplyButtonOptions
} from './helpers/interactive.js'
import { sendFile as sendFileHelper, sendPtv as sendPtvHelper, type SendFileOptions } from './helpers/media.js'
import { sendMetaMsg as sendMetaMsgHelper, type MetaOptions, type MetaSection } from './helpers/meta.js'
import {
   pollResult as pollResultHelper,
   sendPoll as sendPollHelper,
   type PollOptions,
   type PollResult
} from './helpers/poll.js'
import type { QuotedLike } from './helpers/quote.js'
import { sendSticker as sendStickerHelper, type SendStickerOptions } from './helpers/sticker.js'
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
} from './helpers/text.js'
import { executePlugins, type LimitStore } from './plugins/executor.js'
import { loadPlugins } from './plugins/loader.js'
import { PluginRegistry } from './plugins/registry.js'
import { createSession, type SessionHandle } from './session/index.js'
import type { Engine } from './types/engine.js'
import type {
   GroupContext,
   GroupRequestContext,
   MessageDeleteContext,
   MessageReceiptContext,
   PollUpdateContext,
   PresenceUpdateContext
} from './types/events.js'
import type { MessageContext } from './types/message.js'
import type { ConnectionOpts } from './types/options.js'

export type ClientSocketOptions = Partial<Omit<UserFacingSocketConfig, 'auth'>>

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

const MAX_RECONNECT_DELAY = 30_000

export class Client extends EventEmitter {
   readonly options: ConnectionOpts
   readonly socketOptions: ClientSocketOptions
   readonly setting: Record<string, unknown>
   readonly context: Record<string, unknown> = {}
   readonly logger: Logger
   readonly plugins = new PluginRegistry()
   /** Optional limit backend used by plugins with `limit`. */
   limits?: LimitStore
   sock?: WASocket
   user?: Contact
   ready = false

   private engine?: Engine
   private session?: SessionHandle
   private connecting = false
   private stopped = false
   private pairingRequested = false
   private reconnectAttempts = 0
   private reconnectTimer?: NodeJS.Timeout
   private pluginWatcher?: FSWatcher
   private pluginReloadTimer?: NodeJS.Timeout

   constructor(options: ConnectionOpts, socketOptions: ClientSocketOptions = {}) {
      super()
      this.options = options
      this.socketOptions = socketOptions
      this.setting = options.setting ?? {}
      this.logger =
         (socketOptions.logger as Logger | undefined) ??
         pino({ level: options.debug ? 'debug' : 'silent' })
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

   /**
    * (Re)create the Baileys socket. Called automatically by the constructor.
    */
   async connect(): Promise<void> {
      if (this.connecting) return
      this.connecting = true
      try {
         const engine = (this.engine ??= resolveEngine(this.options.engines))
         this.session ??= await createSession(engine, this.options.create_session)
         const auth = {
            creds: this.session.state.creds,
            keys: engine.makeCacheableSignalKeyStore
               ? engine.makeCacheableSignalKeyStore(this.session.state.keys, this.logger)
               : this.session.state.keys
         }
         const version =
            this.socketOptions.version ??
            (engine.fetchLatestBaileysVersion
               ? (await engine.fetchLatestBaileysVersion().catch(() => undefined))?.version
               : undefined)
         const browser = this.resolveBrowser()
         this.pairingRequested = false
         this.stopped = false
         this.sock = engine.makeWASocket({
            ...this.socketOptions,
            ...(version ? { version } : {}),
            ...(browser ? { browser } : {}),
            ...(this.options.online !== undefined
               ? { markOnlineOnConnect: this.options.online }
               : {}),
            auth,
            logger: this.logger
         })
         this.attach()
         this.emit('connect')
      } finally {
         this.connecting = false
      }
   }

   /**
    * Raw Baileys socket. Throws when the client is not connected yet.
    */
   get socket(): WASocket {
      if (!this.sock) throw new ZirconiumError('Client is not connected yet.', 'NOT_CONNECTED')
      return this.sock
   }

   /**
    * Raw Baileys event emitter.
    */
   get ev(): WASocket['ev'] {
      return this.socket.ev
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
    * Log out from WhatsApp and wipe the stored session.
    */
   async logout(): Promise<void> {
      this.stopped = true
      this.clearReconnect()
      this.stopPluginWatch()
      try {
         await this.sock?.logout()
      } finally {
         await this.session?.store.clear()
         this.sock = undefined
         this.ready = false
      }
   }

   /**
    * Close the socket without logging out, keeping the session for later.
    */
   close(): void {
      this.stopped = true
      this.clearReconnect()
      this.stopPluginWatch()
      this.sock?.end(undefined)
      this.sock = undefined
      this.ready = false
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

   private attach(): void {
      const sock = this.sock
      if (!sock) return
      sock.ev.on('creds.update', () => {
         void this.session?.saveCreds()
      })
      sock.ev.on('connection.update', update => {
         void this.handleConnection(update).catch(error => this.reportError(error))
      })
      attachEvents(this)
   }

   private async handleConnection(update: Partial<ConnectionState>): Promise<void> {
      const { connection, lastDisconnect, qr } = update

      if (qr) {
         if (this.options.pairing?.state) {
            if (!this.pairingRequested && !this.sock?.authState.creds.registered) {
               this.pairingRequested = true
               void this.requestPairing()
            }
         } else {
            this.emit('qr', qr)
         }
      }

      if (connection === 'open') {
         this.ready = true
         this.reconnectAttempts = 0
         this.user = this.sock?.user
         if (this.options.online) await this.sock?.sendPresenceUpdate('available')
         this.emit('ready')
         return
      }

      if (connection !== 'close') return

      this.ready = false
      if (this.stopped) return

      const statusCode = (
         lastDisconnect?.error as { output?: { statusCode?: number } } | undefined
      )?.output?.statusCode

      if (statusCode === this.engine?.DisconnectReason.loggedOut) {
         await this.session?.store.clear()
         this.reportError(
            new ZirconiumError('Session logged out. Pair the device again.', 'LOGGED_OUT')
         )
         return
      }

      this.scheduleReconnect()
   }

   private scheduleReconnect(): void {
      if (this.reconnectTimer) return
      const delay = Math.min(1000 * 2 ** this.reconnectAttempts, MAX_RECONNECT_DELAY)
      this.reconnectAttempts++
      this.reconnectTimer = setTimeout(() => {
         this.reconnectTimer = undefined
         void this.connect().catch(error => this.reportError(error))
      }, delay)
   }

   private clearReconnect(): void {
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
      this.reconnectTimer = undefined
   }

   private async requestPairing(): Promise<void> {
      const pairing = this.options.pairing
      if (!pairing || !this.sock) return
      try {
         const number = String(pairing.number).replace(/\D/g, '')
         const code = await this.sock.requestPairingCode(number, pairing.code)
         this.emit('pairing', code)
      } catch (error) {
         this.pairingRequested = false
         this.reportError(
            new ZirconiumError('Failed to request a pairing code.', 'PAIRING_FAILED', {
               cause: error
            })
         )
      }
   }

   private resolveBrowser(): WABrowserDescription | undefined {
      if (this.socketOptions.browser) return this.socketOptions.browser
      const browsers = this.engine?.Browsers
      switch (this.options.stealth) {
         case 'ios':
            return ['iOS', 'IOS_PHONE', '17.0']
         case 'android':
            return ['Android', 'ANDROID_PHONE', '14']
         case 'web':
            return browsers?.ubuntu('Chrome') ?? ['Ubuntu', 'Chrome', '22.04.4']
         case 'desktop':
            return browsers?.windows('Chrome') ?? ['Windows', 'Chrome', '10.0.22631']
         default:
            return undefined
      }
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
