import { describe, expect, it } from 'vitest'
import { DisconnectReason } from 'baileys'
import { connectionAction, type ConnectionAction } from '../../src/core/connection.js'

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
      expect(connectionAction(DisconnectReason.connectionClosed, DisconnectReason)).toBe('reconnect')
      expect(connectionAction(DisconnectReason.unavailableService, DisconnectReason)).toBe(
         'reconnect'
      )
   })

   it('reconnects with backoff for unknown codes', () => {
      expect(connectionAction(499, DisconnectReason)).toBe('reconnect')
   })
})
