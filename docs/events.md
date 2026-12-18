# Events

Zirconium maps raw Baileys events onto semantic events. Every raw event remains available through `client.ev` (or `client.sock.ev`).

```js
client.on('message', (m) => console.log(m.chat, m.body))
```

## Connection events

| Event     | Payload        | When                                            |
| --------- | -------------- | ----------------------------------------------- |
| `connect` | —              | A socket has been created                       |
| `pairing` | `code: string` | Pairing code requested (`pairing.state = true`) |
| `qr`      | `qr: string`   | QR string to scan (`pairing.state = false`)     |
| `ready`   | —              | Connection opened and the bot is online         |
| `error`   | `error: Error` | Connection, pairing or plugin error             |

## Message events

| Event             | Payload                 | Source                                         |
| ----------------- | ----------------------- | ---------------------------------------------- |
| `message`         | `MessageContext`        | Incoming message (`messages.upsert`, `notify`) |
| `stories`         | `MessageContext`        | Status broadcast (`status@broadcast`)          |
| `message.delete`  | `MessageDeleteContext`  | Revoked message                                |
| `message.receipt` | `MessageReceiptContext` | Delivery/read receipt                          |
| `poll`            | `PollUpdateContext`     | Poll vote update                               |

The `message` event is emitted for `messages.upsert` updates of type `notify`. Status broadcasts are delivered as `stories` instead.

## Group and call events

| Event           | Payload               | Source               |
| --------------- | --------------------- | -------------------- |
| `group.add`     | `GroupContext`        | Participant added    |
| `group.remove`  | `GroupContext`        | Participant removed  |
| `group.promote` | `GroupContext`        | Participant promoted |
| `group.demote`  | `GroupContext`        | Participant demoted  |
| `group.request` | `GroupRequestContext` | Join request         |
| `caller`        | `WACallEvent`         | Incoming call event  |

## Presence and identity

| Event             | Payload             |
| ----------------- | ------------------- |
| `presence.update` | `{ id, presences }` |
| `lid-mapping`     | `{ pn, lid }`       |

## Payload shapes

```ts
interface MessageDeleteContext {
   key: WAMessageKey
   chat: string
   sender: string
   fromMe: boolean
   isGroup: boolean
}

interface MessageReceiptContext {
   key: WAMessageKey
   receipt: proto.IUserReceipt
}

interface GroupContext {
   chat: string
   author: string
   participants: GroupParticipant[]
}

interface GroupRequestContext {
   chat: string
   author: string
   participant: string
   action: RequestJoinAction
   method: RequestJoinMethod
}

interface PollUpdateContext {
   key: WAMessageKey
   chat: string
   sender: string
   updates: proto.IPollUpdate[]
}
```

These interfaces are exported from the package.

## Raw Baileys events

```js
client.ev.on('messages.upsert', (update) => console.log(update))
client.ev.on('groups.update', (update) => console.log(update))
```

See the Baileys documentation for the full raw event list.
