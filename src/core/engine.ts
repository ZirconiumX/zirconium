import type * as Baileys from 'baileys'
import { ZirconiumError } from './errors.js'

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

const REQUIRED = ['makeWASocket', 'initAuthCreds', 'proto', 'DisconnectReason'] as const

/**
 * Pick the first engine that looks like a usable Baileys build.
 */
export function resolveEngine(engines: unknown[]): Engine {
   for (const candidate of engines) {
      if (!candidate || typeof candidate !== 'object') continue
      const engine = candidate as Partial<Engine>
      if (REQUIRED.every((key) => engine[key] !== undefined)) return engine as Engine
   }
   throw new ZirconiumError(
      'No valid Baileys engine found. Pass one via { engines: [baileys] }.',
      'NO_ENGINE'
   )
}
