import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Client, Config } from '@zirconiumx/zirconium'
import * as baileys from 'baileys'
import { Database } from './lib/database.js'

const root = fileURLToPath(new URL('.', import.meta.url))
const config = JSON.parse(await readFile(join(root, 'config.json'), 'utf-8'))

Config.setup({
   owner: config.owner,
   ownerName: config.owner_name,
   prefixes: config.prefixes,
   header: config.header,
   footer: config.footer
})

const db = await new Database(join(root, 'data', 'database.json')).init()

// In-memory message store and group cache for the socket options below.
// Production bots should persist the message store (and the group cache) so it survives restarts.
const messageStore = new Map()
const groupCache = new Map()
const retryCounters = new Map()
const storeKey = (key) => `${key.remoteJid}:${key.id}:${key.fromMe ? 'me' : 'them'}`

// Retry counters must survive reconnects, so the cache lives outside the socket.
const msgRetryCounterCache = {
   get: (key) => retryCounters.get(key),
   set: (key, value) => retryCounters.set(key, value),
   del: (key) => retryCounters.delete(key),
   flushAll: () => retryCounters.clear()
}

const client = new Client(
   {
      custom_id: 'zirconium',
      engines: [baileys],
      pairing: config.pairing,
      create_session: { type: 'local', session: join(root, 'session') },
      plugsdir: join(root, 'plugins'),
      prefixes: config.prefixes,
      setting: { header: config.header, footer: config.footer },
      debug: process.env.DEBUG === 'true' || Boolean(config.debug)
   },
   {
      browser: ['Ubuntu', 'Chrome', '22.04.4'],
      // Pin the version you tested instead of fetching it on every connect.
      version: baileys.DEFAULT_CONNECTION_CONFIG.version,
      // Stay offline so the phone keeps receiving notifications.
      markOnlineOnConnect: false,
      // Skip broadcasts (including status) and newsletters.
      shouldIgnoreJid: (jid) =>
         Boolean(baileys.isJidBroadcast(jid) || baileys.isJidNewsletter(jid)),
      // Retry resends and poll vote decryption read messages from the store.
      getMessage: async (key) => messageStore.get(storeKey(key)),
      cachedGroupMetadata: async (jid) => groupCache.get(jid),
      msgRetryCounterCache
   }
)

// Extra context is passed to every plugin.
client.context.db = db
client.limits = {
   get: (id) => db.get(`limits.${id}`, config.limit ?? 15),
   set: (id, value) => db.set(`limits.${id}`, value)
}

client.on('pairing', (code) => {
   console.log(`\nPairing code: ${code}`)
   console.log('WhatsApp > Linked devices > Link with phone number instead\n')
})
client.on('qr', (qr) => console.log('Scan this QR in WhatsApp > Linked devices:', qr))
client.on('ready', () =>
   console.log(`Connected as ${client.user?.name ?? client.user?.id ?? 'bot'}`)
)
client.on('error', (error) => console.error('[example]', error))

// Keep the message store and the group cache warm for retries, poll votes and group sends.
client.on('message', (m) => messageStore.set(storeKey(m.key), m.message.message))
const warmGroup = async ({ chat }) =>
   groupCache.set(chat, await client.sock.groupMetadata(chat).catch(() => undefined))
client.on('group.add', warmGroup)
client.on('group.remove', warmGroup)
