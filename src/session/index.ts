import type { AuthenticationState } from 'baileys'
import { ZirconiumError } from '../errors.js'
import type { Engine } from '../types/engine.js'
import type { SessionOptions, SessionStore } from '../types/session.js'
import { useStoreAuthState } from './auth.js'
import { LocalSessionStore } from './local.js'
import { MongoSessionStore } from './mongo.js'
import { MySqlSessionStore } from './mysql.js'
import { PostgresSessionStore } from './postgres.js'
import { RedisSessionStore } from './redis.js'
import { SqliteSessionStore } from './sqlite.js'

export interface SessionHandle {
   state: AuthenticationState
   saveCreds: () => Promise<void>
   store: SessionStore
}

/**
 * Create the authentication state for a session backend.
 */
export async function createSession(
   engine: Engine,
   options: SessionOptions = { type: 'local', session: 'session' }
): Promise<SessionHandle> {
   const config = String(options.config ?? '')
   let store: SessionStore
   switch (options.type) {
      case 'local':
         store = new LocalSessionStore(options.session)
         break
      case 'mongo':
         store = await MongoSessionStore.create(config, options.session)
         break
      case 'redis':
         store = await RedisSessionStore.create(config, options.session)
         break
      case 'postgres':
         store = await PostgresSessionStore.create(config, options.session)
         break
      case 'mysql':
         store = await MySqlSessionStore.create(config, options.session)
         break
      case 'sqlite':
         store = await SqliteSessionStore.create(config, options.session)
         break
      default:
         throw new ZirconiumError(
            `Session type "${options.type}" is not supported.`,
            'NO_SESSION'
         )
   }
   const auth = await useStoreAuthState(engine, store)
   return { ...auth, store }
}
