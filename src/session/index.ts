import type { AuthenticationState } from 'baileys'
import type { Engine } from '../core/engine.js'
import { useStoreAuthState } from './auth.js'
import { LocalSessionStore } from './local.js'
import { MongoSessionStore } from './mongo.js'
import { MySqlSessionStore } from './mysql.js'
import { PostgresSessionStore } from './postgres.js'
import { RedisSessionStore } from './redis.js'
import { createSessionStore, registerSession } from './registry.js'
import { SqliteSessionStore } from './sqlite.js'
import type { SessionOptions, SessionStore } from './types.js'

export { LocalSessionStore } from './local.js'
export { MongoSessionStore } from './mongo.js'
export { MySqlSessionStore } from './mysql.js'
export { PostgresSessionStore } from './postgres.js'
export { RedisSessionStore } from './redis.js'
export type { SessionFactory, SessionFactoryOptions } from './registry.js'
export { createSessionStore, registeredSessionTypes, registerSession } from './registry.js'
export { SqliteSessionStore } from './sqlite.js'
export type { SessionOptions, SessionStore, SessionType } from './types.js'

export interface SessionHandle {
   state: AuthenticationState
   saveCreds: () => Promise<void>
   store: SessionStore
}

registerSession('local', async ({ session }) => new LocalSessionStore(session))
registerSession('mongo', ({ session, config }) => MongoSessionStore.create(config, session))
registerSession('redis', ({ session, config }) => RedisSessionStore.create(config, session))
registerSession('postgres', ({ session, config }) => PostgresSessionStore.create(config, session))
registerSession('mysql', ({ session, config }) => MySqlSessionStore.create(config, session))
registerSession('sqlite', ({ session, config }) => SqliteSessionStore.create(config, session))

/**
 * Create the authentication state for a session backend.
 */
export async function createSession(
   engine: Engine,
   options: SessionOptions = { type: 'local', session: 'session' }
): Promise<SessionHandle> {
   const config = String(options.config ?? '')
   const store = await createSessionStore(options.type, { session: options.session, config })
   const auth = await useStoreAuthState(engine, store)
   return { ...auth, store }
}
