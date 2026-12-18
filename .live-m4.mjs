import * as baileys from 'baileys'
import { pino } from 'pino'
import { Client, Config } from './dist/index.js'

Config.setup({
   owner: '6285185985868',
   ownerName: 'Owner',
   prefixes: ['.'],
   header: 'Zirconium',
   footer: '© Zirconium'
})

const client = new Client(
   {
      custom_id: 'zirconium-m4',
      engines: [baileys],
      pairing: { state: true, number: '6285185985868' },
      create_session: { type: 'local', session: '/tmp/opencode/zirconium-pairing/session' },
      plugsdir: '/home/debian/zirconium/example/plugins',
      prefixes: ['.'],
      setting: { header: 'Zirconium', footer: '© Zirconium' },
      debug: false
   },
   { browser: ['Ubuntu', 'Chrome', '22.04.4'], logger: pino({ level: 'info' }) }
)

client.context.db = { get: (_key, fallback) => fallback, set: () => {} }
client.limits = { get: () => 15, set: () => {} }

client.on('ready', () => console.log('READY'))
client.on('message', m =>
   console.log(
      `MESSAGE chat=${m.chat} mtype=${m.mtype} quoted=${m.quoted?.mtype ?? '-'} body=${JSON.stringify(m.body)}`
   )
)
client.on('error', error => console.error('ERROR', error))
