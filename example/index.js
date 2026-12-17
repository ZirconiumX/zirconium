import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as baileys from 'baileys'
import { Client, Config } from '@zirconiumx/zirconium'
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
      markOnlineOnConnect: true
   }
)

// Extra context is passed to every plugin.
client.context.db = db
client.limits = {
   get: id => db.get(`limits.${id}`, config.limit ?? 15),
   set: (id, value) => db.set(`limits.${id}`, value)
}

client.on('pairing', code => {
   console.log(`\nPairing code: ${code}`)
   console.log('WhatsApp > Linked devices > Link with phone number instead\n')
})
client.on('qr', qr => console.log('Scan this QR in WhatsApp > Linked devices:', qr))
client.on('ready', () => console.log(`Connected as ${client.user?.name ?? client.user?.id ?? 'bot'}`))
client.on('error', error => console.error('[example]', error))
