import { EventEmitter } from 'node:events'
import { pino, type Logger } from 'pino'
import type {
   ConnectionState,
   Contact,
   UserFacingSocketConfig,
   WABrowserDescription,
   WASocket
} from 'baileys'
import { createSession, type SessionHandle } from '../session/index.js'
import type { ConnectionOpts } from '../types/options.js'
import { resolveEngine, type Engine } from './engine.js'
import { ZirconiumError } from './errors.js'

export type ClientSocketOptions = Partial<Omit<UserFacingSocketConfig, 'auth'>>

export interface ConnectionEvents {
   connect: []
   pairing: [code: string]
   qr: [qr: string]
   ready: []
   error: [error: Error]
}

const MAX_RECONNECT_DELAY = 30_000

/**
 * Owns the Baileys socket lifecycle: connecting, reconnecting, pairing and shutdown.
 */
export class Connection extends EventEmitter {
   readonly options: ConnectionOpts
   readonly socketOptions: ClientSocketOptions
   readonly logger: Logger
   sock?: WASocket
   user?: Contact
   ready = false
   engine?: Engine
   session?: SessionHandle
   connecting = false
   stopped = false
   pairingRequested = false
   reconnectAttempts = 0
   reconnectTimer?: NodeJS.Timeout

   constructor(options: ConnectionOpts, socketOptions: ClientSocketOptions = {}) {
      super()
      this.options = options
      this.socketOptions = socketOptions
      this.logger =
         (socketOptions.logger as Logger | undefined) ??
         pino({ level: options.debug ? 'debug' : 'silent' })
   }

   /**
    * (Re)create the Baileys socket.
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
    * Log out from WhatsApp and wipe the stored session.
    */
   async logout(): Promise<void> {
      this.stopped = true
      this.clearReconnect()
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
      this.sock?.end(undefined)
      this.sock = undefined
      this.ready = false
   }

   attach(): void {
      const sock = this.sock
      if (!sock) return
      sock.ev.on('creds.update', () => {
         void this.session?.saveCreds()
      })
      sock.ev.on('connection.update', update => {
         void this.handleConnection(update).catch(error => this.reportError(error))
      })
   }

   async handleConnection(update: Partial<ConnectionState>): Promise<void> {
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

   scheduleReconnect(): void {
      if (this.reconnectTimer) return
      const delay = Math.min(1000 * 2 ** this.reconnectAttempts, MAX_RECONNECT_DELAY)
      this.reconnectAttempts++
      this.reconnectTimer = setTimeout(() => {
         this.reconnectTimer = undefined
         void this.connect().catch(error => this.reportError(error))
      }, delay)
   }

   clearReconnect(): void {
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
      this.reconnectTimer = undefined
   }

   async requestPairing(): Promise<void> {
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

   resolveBrowser(): WABrowserDescription | undefined {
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

   reportError(error: unknown): void {
      const err = error instanceof Error ? error : new Error(String(error))
      if (this.listenerCount('error') > 0) this.emit('error', err)
      else console.error('[zirconium]', err)
   }

   override on<K extends keyof ConnectionEvents>(
      event: K,
      listener: (...args: ConnectionEvents[K]) => void
   ): this
   override on(event: string | symbol, listener: (...args: any[]) => void): this
   override on(event: string | symbol, listener: (...args: any[]) => void): this {
      return super.on(event, listener)
   }

   override emit<K extends keyof ConnectionEvents>(event: K, ...args: ConnectionEvents[K]): boolean
   override emit(event: string | symbol, ...args: any[]): boolean
   override emit(event: string | symbol, ...args: any[]): boolean {
      return super.emit(event, ...args)
   }
}
