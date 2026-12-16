import { ZirconiumError } from './errors.js'
import type { Engine } from './types/engine.js'

const REQUIRED = ['makeWASocket', 'initAuthCreds', 'proto', 'DisconnectReason'] as const

/**
 * Pick the first engine that looks like a usable Baileys build.
 */
export function resolveEngine(engines: unknown[]): Engine {
   for (const candidate of engines) {
      if (!candidate || typeof candidate !== 'object') continue
      const engine = candidate as Partial<Engine>
      if (REQUIRED.every(key => engine[key] !== undefined)) return engine as Engine
   }
   throw new ZirconiumError(
      'No valid Baileys engine found. Pass one via { engines: [baileys] }.',
      'NO_ENGINE'
   )
}
