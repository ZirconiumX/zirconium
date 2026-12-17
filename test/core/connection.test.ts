import { DisconnectReason, type ReconnectContext } from 'baileys'
import { describe, expect, it } from 'vitest'
import {
   type ConnectionAction,
   connectionAction,
   reconnectDelay
} from '../../src/core/connection.js'

function context(
   statusCode: number | undefined,
   overrides: Partial<ReconnectContext> = {}
): ReconnectContext {
   return {
      statusCode,
      initiatedBy: 'remote',
      attempt: 1,
      isLoggedIn: true,
      error: undefined,
      ...overrides
   } as ReconnectContext
}

describe('connectionAction', () => {
   const cases: Array<[number | undefined, ConnectionAction]> = [
      [DisconnectReason.restartRequired, 'reconnect-now'],
      [DisconnectReason.loggedOut, 'clear-session'],
      [DisconnectReason.connectionReplaced, 'stop'],
      [DisconnectReason.forbidden, 'stop'],
      [DisconnectReason.multideviceMismatch, 'stop'],
      [DisconnectReason.timedOut, 'reconnect'],
      [DisconnectReason.badSession, 'reconnect'],
      [undefined, 'reconnect']
   ]

   it.each(cases)('maps status %s to %s', (statusCode, action) => {
      expect(connectionAction(statusCode, DisconnectReason)).toBe(action)
   })

   it('reconnects with backoff for other known codes', () => {
      expect(connectionAction(DisconnectReason.connectionClosed, DisconnectReason)).toBe(
         'reconnect'
      )
      expect(connectionAction(DisconnectReason.unavailableService, DisconnectReason)).toBe(
         'reconnect'
      )
   })

   it('reconnects with backoff for unknown codes', () => {
      expect(connectionAction(499, DisconnectReason)).toBe('reconnect')
   })
})

describe('reconnectDelay', () => {
   it('reconnects immediately after pairing', () => {
      expect(reconnectDelay(context(DisconnectReason.restartRequired), DisconnectReason)).toBe(0)
   })

   it('stops on terminal codes', () => {
      for (const code of [
         DisconnectReason.loggedOut,
         DisconnectReason.connectionReplaced,
         DisconnectReason.forbidden,
         DisconnectReason.multideviceMismatch
      ]) {
         expect(reconnectDelay(context(code), DisconnectReason)).toBe(false)
      }
   })

   it('stops after a local disconnect', () => {
      expect(
         reconnectDelay(
            context(DisconnectReason.connectionClosed, { initiatedBy: 'local' }),
            DisconnectReason
         )
      ).toBe(false)
   })

   it('backs off exponentially with jitter', () => {
      const first = reconnectDelay(context(DisconnectReason.timedOut), DisconnectReason) as number
      expect(first).toBeGreaterThanOrEqual(1000)
      expect(first).toBeLessThan(1250)

      const later = reconnectDelay(
         context(DisconnectReason.timedOut, { attempt: 3 }),
         DisconnectReason
      ) as number
      expect(later).toBeGreaterThanOrEqual(4000)
      expect(later).toBeLessThan(4250)
   })

   it('caps the backoff', () => {
      const delay = reconnectDelay(
         context(DisconnectReason.unavailableService, { attempt: 20 }),
         DisconnectReason
      ) as number
      expect(delay).toBeGreaterThanOrEqual(30_000)
      expect(delay).toBeLessThan(30_250)
   })

   it('backs off for unknown codes', () => {
      const delay = reconnectDelay(context(undefined), DisconnectReason) as number
      expect(delay).toBeGreaterThanOrEqual(1000)
   })
})
