import { ZirconiumError } from '../core/errors.js'
import type { SessionStore, SessionType } from '../types/session.js'

export interface SessionFactoryOptions {
   session: string
   config: string
}

export type SessionFactory = (options: SessionFactoryOptions) => Promise<SessionStore>

const factories = new Map<SessionType, SessionFactory>()

/**
 * Register the factory used to build a session backend.
 */
export function registerSession(type: SessionType, factory: SessionFactory): void {
   factories.set(type, factory)
}

/**
 * Build a session backend, rejecting types without a registered factory.
 */
export async function createSessionStore(
   type: SessionType,
   options: SessionFactoryOptions
): Promise<SessionStore> {
   const factory = factories.get(type)
   if (!factory) {
      throw new ZirconiumError(`Session type "${type}" is not supported.`, 'NO_SESSION')
   }
   return factory(options)
}

/**
 * Session types that currently have a registered factory.
 */
export function registeredSessionTypes(): SessionType[] {
   return [...factories.keys()]
}
