# Deployment

This guide covers running a Zirconium bot as a long-lived process. It assumes a
small entrypoint similar to [`example/index.js`](../example/index.js) and focuses
on the parts that differ between a laptop and a server: process supervision,
session persistence, media dependencies, logging, shutdown and health checks.

## Requirements

- Node.js 20 or newer. SQLite session storage needs Node.js 22.5 or newer
  because it uses the built-in `node:sqlite` module.
- `baileys` as a peer dependency (`>=7.2.3 <8`), plus any driver for the session
  backend you use (`mongodb`, `ioredis`, `pg`, `mysql2`).
- FFmpeg in `PATH` if you send stickers, voice notes or converted images. It is
  optional otherwise.
- A writable directory for the local session and for temporary files.

Install the runtime dependencies from your bot project, not from the library:

```bash
npm install @zirconiumx/zirconium baileys
```

## One process per number

A WhatsApp session may have only one live socket. When a second process connects
with the same credentials, WhatsApp disconnects one of them with status code 440
(`connectionReplaced`). If both processes reconnect, they keep kicking each
other.

Run exactly one process per session:

- PM2: one app, `instances: 1`, fork mode. Never cluster mode.
- systemd: one service unit.
- Docker: one container. Do not scale the service above one replica.

Give every bot its own number and its own session directory or key prefix. A
development copy running next to the production bot is enough to cause a 440
loop.

## Production entrypoint

Read secrets and the pairing number from the environment rather than committing
them. This entrypoint keeps the same shape as the example bot:

```js
import * as baileys from 'baileys'
import { Client, Config } from '@zirconiumx/zirconium'

const number = process.env.WA_NUMBER ?? ''
const owner = process.env.WA_OWNER ?? ''

Config.setup({ owner, prefixes: ['.'] })

const client = new Client(
   {
      custom_id: 'zirconium-bot',
      engines: [baileys],
      pairing: number ? { state: true, number } : undefined,
      create_session: { type: 'local', session: process.env.SESSION_DIR ?? 'session' },
      plugsdir: process.env.PLUGINS_DIR ?? 'plugins',
      debug: process.env.DEBUG === 'true'
   },
   {
      version: baileys.DEFAULT_CONNECTION_CONFIG.version,
      markOnlineOnConnect: false
   }
)

client.on('pairing', (code) => console.log('Pairing code:', code))
client.on('ready', () => console.log('Connected as', client.user?.id))
client.on('error', (error) => console.error('[bot]', error))
```

Pin the Baileys version in `package.json` and commit the lockfile. The WhatsApp
Web version sent during the handshake should also be pinned, as shown above,
instead of fetched on every connect. See
[Socket configuration](./socket-config.md#pin-the-version).

## PM2

Use fork mode with a single instance. `ecosystem.config.cjs`:

```js
module.exports = {
   apps: [
      {
         name: 'zirconium-bot',
         script: 'index.js',
         instances: 1,
         exec_mode: 'fork',
         autorestart: true,
         restart_delay: 5000,
         max_restarts: 10,
         env: { NODE_ENV: 'production' }
      }
   ]
}
```

```bash
pm2 start ecosystem.config.cjs
pm2 logs zirconium-bot
pm2 save
pm2 startup
```

Do not use `pm2 start index.js -i max` or `exec_mode: 'cluster'`. Both create
multiple processes that share the same session.

## systemd

`/etc/systemd/system/zirconium-bot.service`:

```ini
[Unit]
Description=Zirconium WhatsApp bot
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=zirconium
Group=zirconium
WorkingDirectory=/opt/zirconium-bot
ExecStart=/usr/bin/node index.js
Restart=on-failure
RestartSec=5
KillSignal=SIGTERM
TimeoutStopSec=20
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Adjust `ExecStart` to the Node binary in use (for example an nvm path), and make
the working directory and session directory writable by the service user. For
the entrypoint above, add `EnvironmentFile=/etc/zirconium-bot.env` (mode 600) to
the `[Service]` section to supply `WA_NUMBER` and `WA_OWNER`.

Then reload and enable the unit:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now zirconium-bot
sudo journalctl -u zirconium-bot -f
```

## Docker

A minimal image with FFmpeg installed:

```dockerfile
FROM node:22-bookworm-slim

RUN apt-get update \
   && apt-get install -y --no-install-recommends ffmpeg \
   && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .
RUN chown -R node:node /app
USER node

ENV NODE_ENV=production
VOLUME ["/app/session"]
CMD ["node", "index.js"]
```

`baileys` and the session driver must be dependencies of your bot project so
`npm ci --omit=dev` installs them. Keep `node_modules`, `session` and `.env` out
of the build context with a `.dockerignore`: the session is a credential and
must never be baked into an image.

`compose.yaml`:

```yaml
services:
   bot:
      build: .
      restart: unless-stopped
      init: true
      stop_grace_period: 20s
      environment:
         WA_NUMBER: "6285xxxxxxxx"
         WA_OWNER: "6285xxxxxxxx"
      volumes:
         - ./session:/app/session
      healthcheck:
         test:
            [
               "CMD",
               "node",
               "-e",
               "fetch('http://127.0.0.1:3000/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
            ]
         interval: 30s
         timeout: 5s
         retries: 3
         start_period: 30s
```

The session volume must be writable by the container user (uid 1000 for the
`node` user in the image above). Without a volume, the session lives inside the
container and disappears on the next deploy. Do not run more than one replica of
this service. The healthcheck assumes the HTTP endpoint from
[Health checks](#health-checks) is listening on port 3000.

## Sessions and backups

The session holds the WhatsApp credentials and Signal keys. With the local
backend it is one JSON file per key inside the session directory; with a database
backend it is a set of rows or keys prefixed with the session name. See
[Sessions](./sessions.md).

- `client.close()` keeps the session for the next start.
- `client.logout()` logs out from WhatsApp and wipes the session.
- A disconnect with `401` (`loggedOut`) wipes the session automatically.

Back up the session while the bot is stopped, so the files are not changing
during the copy:

```bash
# local backend
tar -czf "session-$(date +%F).tar.gz" session

# restore
tar -xzf session-2026-01-01.tar.gz
```

For a database backend, use the database's own backup tooling (`mongodump`,
`pg_dump`, `mysqldump`, Redis persistence, or a copy of the SQLite file while
closed). Restoring a backup restores the paired device, so treat it like a
credential: keep it out of version control and restrict permissions.

```bash
chmod 700 session
```

In containers, always mount the session on a persistent volume. In a fresh
container, any session not on the volume is gone.

## FFmpeg and media

FFmpeg is used for sticker conversion, voice notes, image conversion and audio
cover art. Install it on the host or in the image:

```bash
# Debian / Ubuntu
sudo apt-get install ffmpeg

# Alpine
apk add ffmpeg

# macOS
brew install ffmpeg
```

The sticker and voice-note paths use the `libwebp` and `libopus` encoders. Check
that your build includes them:

```bash
ffmpeg -version
ffmpeg -encoders 2>/dev/null | grep -E 'libwebp|libopus'
```

Availability is checked once per process and cached. If you install FFmpeg while
the bot is running, restart it. Converting audio cover art also writes temporary
files to the system temp directory, so that directory must be writable.

## Logging

By default the client logs nothing. When you do not pass a logger,
`debug: true` sets the internal logger to debug level; it also enables plugin
cache busting and hot reload. For structured logs, pass your own pino logger as
a socket option (install `pino` in your bot project if it is not already a
dependency):

```js
import pino from 'pino'

const logger = pino({ level: process.env.LOG_LEVEL ?? 'info' })
const client = new Client(options, { logger })
```

Log errors with their machine-readable code:

```js
client.on('error', (error) => {
   const code = error?.code ?? 'UNKNOWN'
   logger.error({ code, err: error }, 'client error')
})
```

Never log the contents of the session directory or print pairing codes to a
public channel; both are credentials. In containers, log to stdout and let the
platform rotate logs. Under systemd, use `journalctl`; under PM2, `pm2 logs`.

## Health checks

`client.ready` is `true` between the socket opening and the next disconnect. It
is the readiness signal:

```js
import { createServer } from 'node:http'

const server = createServer((request, response) => {
   if (request.url !== '/health') {
      response.writeHead(404).end()
      return
   }
   const body = JSON.stringify({
      ready: client.ready,
      userId: client.user?.id ?? null
   })
   response.writeHead(client.ready ? 200 : 503, { 'content-type': 'application/json' })
   response.end(body)
})

server.listen(Number(process.env.PORT) || 3000, process.env.HOST || '127.0.0.1')
```

The endpoint is local to the process by default. In Docker the healthcheck runs
inside the container, so `127.0.0.1` works; bind `0.0.0.0` and publish a port only
if you need to probe it from outside.

Treat liveness (the process is running) and readiness (`client.ready`) as
separate checks. After a terminal disconnect (440, 403, 411) the client stops
reconnecting but the process stays alive, so readiness remains false. Alert on
that state and fix the cause; restarting blindly can repeat a 440 loop while a
stray process is still running.

## Graceful shutdown

On `SIGTERM` or `SIGINT`, close the socket without logging out, stop the health
server and exit. Logging out on every deploy would force you to pair the device
again.

```js
const shutdown = (signal) => {
   logger.info({ signal }, 'shutting down')
   client.close()
   server.close(() => process.exit(0))
   setTimeout(() => process.exit(0), 10_000).unref()
}

process.once('SIGTERM', () => shutdown('SIGTERM'))
process.once('SIGINT', () => shutdown('SIGINT'))
```

`client.close()` also stops the plugin watcher. Keep the session directory; the
next start reuses it.

## Upgrades

1. Back up the session.
2. Install the new dependencies with `npm ci`.
3. Restart the process and watch the logs until `ready` fires.

The session format is stable across restarts, so an upgrade does not normally
require pairing again. Pin the `baileys` version you tested and upgrade it
deliberately.
