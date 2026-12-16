import type * as Baileys from 'baileys'

/**
 * Minimal surface a Baileys compatible engine must provide.
 */
export interface Engine {
   makeWASocket: typeof Baileys.makeWASocket
   initAuthCreds: typeof Baileys.initAuthCreds
   proto: typeof Baileys.proto
   DisconnectReason: typeof Baileys.DisconnectReason
   fetchLatestBaileysVersion?: typeof Baileys.fetchLatestBaileysVersion
   makeCacheableSignalKeyStore?: typeof Baileys.makeCacheableSignalKeyStore
   Browsers?: typeof Baileys.Browsers
}
