import type { SessionOptions } from '../session/types.js'

export type StealthDevice = 'ios' | 'android' | 'web' | 'desktop'

export interface PairingOptions {
   /** true to log in with a pairing code, false to scan a QR code. */
   state: boolean
   /** The WhatsApp number the bot runs on. */
   number: string | number
   /** Optional custom pairing code (8 alphanumeric characters). */
   code?: string
}

/**
 * Options accepted by the Client constructor.
 */
export interface ConnectionOpts {
   online?: boolean
   presence?: boolean
   bypass_disappearing?: boolean
   server?: boolean
   /** Returns true when a JID belongs to a bot account. */
   bot?: (id: string) => boolean
   stealth?: StealthDevice
   custom_id: string
   pairing?: PairingOptions
   multiple?: boolean
   create_session?: SessionOptions
   setting?: Record<string, unknown>
   /** Baileys compatible engines; the first valid one is used. */
   engines: unknown[]
   /** Plugin directory. Defaults to "plugins". */
   plugsdir?: string
   /** Command prefixes. Defaults to Config.prefixes. */
   prefixes?: string[]
   debug: boolean
}
