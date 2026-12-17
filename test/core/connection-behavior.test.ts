import { EventEmitter } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as baileys from 'baileys'
import { pino } from 'pino'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Connection } from '../../src/core/connection.js'
import type { Engine } from '../../src/core/engine.js'
import type { ZirconiumError } from '../../src/core/errors.js'
import type { ConnectionOpts } from '../../src/types/options.js'

const silent = pino({ level: 'silent' })

function createSocket() {
   return {
      ev: new EventEmitter(),
      connect: vi.fn().mockResolvedValue(undefined),
      disconnect: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockResolvedValue(undefined),
      requestPairingCode: vi.fn().mockResolvedValue('ABCD-1234'),
      user: { id: '628111:1@s.whatsapp.net' },
      authState: { creds: { registered: false } },
      ws: { config: { logger: silent } }
   }
}

type FakeSocket = ReturnType<typeof createSocket>

function createEngine(socket: FakeSocket): Engine {
   return {
      makeWASocket: vi.fn(() => socket) as unknown as Engine['makeWASocket'],
      initAuthCreds: baileys.initAuthCreds,
      proto: baileys.proto,
      DisconnectReason: baileys.DisconnectReason
   }
}

function connectionOptions(
   directory: string,
   engine: Engine,
   overrides: Partial<ConnectionOpts> = {}
): ConnectionOpts {
   return {
      custom_id: 'test',
      engines: [engine],
      create_session: { type: 'local', session: directory },
      debug: false,
      ...overrides
   }
}

let connection: Connection | undefined
let directory = ''

beforeEach(async () => {
   directory = await mkdtemp(join(tmpdir(), 'zirconium-conn-'))
})

afterEach(async () => {
   connection?.close()
   connection = undefined
   await rm(directory, { recursive: true, force: true })
})

async function start(overrides: Partial<ConnectionOpts> = {}) {
   const socket = createSocket()
   const engine = createEngine(socket)
   const errors: Error[] = []
   const conn = new Connection(connectionOptions(directory, engine, overrides))
   connection = conn
   conn.on('error', (error) => errors.push(error))
   await conn.connect()
   return { socket, engine, errors, connection: conn }
}

function close(socket: FakeSocket, statusCode: number): void {
   socket.ev.emit('connection.update', {
      connection: 'close',
      lastDisconnect: { error: { output: { statusCode } } }
   })
}

describe('Connection behavior', () => {
   it('requests a pairing code once and emits it', async () => {
      const { socket, connection } = await start({
         pairing: { state: true, number: '+62 811-1' }
      })
      const codes: string[] = []
      connection.on('pairing', (code) => codes.push(code))

      socket.ev.emit('connection.update', { qr: 'qr-1' })

      await vi.waitFor(() => expect(codes).toEqual(['ABCD-1234']))
      expect(socket.requestPairingCode).toHaveBeenCalledTimes(1)
      const number = socket.requestPairingCode.mock.calls[0]?.[0]
      expect(number).toBe('628111')
      expect(number).toMatch(/^\d+$/)

      socket.ev.emit('connection.update', { qr: 'qr-2' })
      await Promise.resolve()
      expect(socket.requestPairingCode).toHaveBeenCalledTimes(1)
   })

   it('marks ready when the connection opens', async () => {
      const { socket, connection } = await start()
      let ready = 0
      connection.on('ready', () => ready++)

      socket.ev.emit('connection.update', { connection: 'open' })

      expect(connection.ready).toBe(true)
      expect(ready).toBe(1)
      expect(connection.user).toEqual({ id: '628111:1@s.whatsapp.net' })
   })

   it('clears the session and reports LOGGED_OUT on 401', async () => {
      const { socket, connection, errors } = await start()
      await connection.session?.saveCreds()
      expect(existsSync(join(directory, 'creds.json'))).toBe(true)

      close(socket, 401)

      await vi.waitFor(() => expect(errors).toHaveLength(1))
      expect((errors[0] as ZirconiumError).code).toBe('LOGGED_OUT')
      expect(connection.stopped).toBe(true)
      expect(existsSync(join(directory, 'creds.json'))).toBe(false)
      expect(existsSync(directory)).toBe(false)
   })

   it('reports CONNECTION_REPLACED and stops on 440', async () => {
      const { socket, connection, errors } = await start()

      close(socket, 440)

      await vi.waitFor(() => expect(errors).toHaveLength(1))
      expect((errors[0] as ZirconiumError).code).toBe('CONNECTION_REPLACED')
      expect(connection.stopped).toBe(true)
   })

   it('reports CONNECTION_REJECTED on 403', async () => {
      const { socket, connection, errors } = await start()

      close(socket, 403)

      await vi.waitFor(() => expect(errors).toHaveLength(1))
      expect((errors[0] as ZirconiumError).code).toBe('CONNECTION_REJECTED')
      expect(connection.stopped).toBe(true)
   })

   it('leaves reconnection to Baileys on 515', async () => {
      const { socket, connection, errors } = await start()

      close(socket, 515)
      await new Promise((resolve) => setTimeout(resolve, 10))

      expect(errors).toHaveLength(0)
      expect(connection.stopped).toBe(false)
      expect(connection.ready).toBe(false)
   })
})
