# Events

`Client` extends Node's `EventEmitter`. Baileys raw events are mapped onto the
semantic events below by `attachEvents`, which runs when the socket is
created. The raw emitter is still available as `client.ev` (`client.sock.ev`),
so you can listen to anything Baileys emits.

```js
client.on('message', (m) => console.log(m.chat, m.body))
```

The `ClientEvents` interface exported from the package root describes the
payload of every event.

## Connection events

| Event     | Payload        | When                                                     |
| --------- | -------------- | -------------------------------------------------------- |
| `connect` | none           | A Baileys socket has been created                        |
| `pairing` | `code: string` | A pairing code was requested (`pairing.state` is true)   |
| `qr`      | `qr: string`   | A QR string is available to scan (`pairing.state` false) |
| `ready`   | none           | The connection is open and the bot is online             |
| `error`   | `error: Error` | A connection, pairing or client-level error              |

`connect` fires once per socket, not on every reconnect. `pairing` and `qr`
are mutually exclusive: the pairing code path is used only when
`options.pairing.state` is true. If no `error` listener is registered, the
client prints errors to the console instead of emitting them.

## Message events

| Event             | Payload                 | Source                                      |
| ----------------- | ----------------------- | ------------------------------------------- |
| `message`         | `MessageContext`        | `messages.upsert` with type `notify`         |
| `stories`         | `MessageContext`        | `messages.upsert` for `status@broadcast`     |
| `message.delete`  | `MessageDeleteContext`  | `messages.update` with a revoke             |
| `message.receipt` | `MessageReceiptContext` | `message-receipt.update`                    |
| `poll`            | `PollUpdateContext`     | `messages.update` with poll votes           |

`message` and `stories` share the same serialization. Every upsert of type
`notify` is normalized into a `MessageContext`; messages that serialize to
`null` (empty, protocol or other system content) are skipped, and status
broadcasts are emitted as `stories` instead of `message`.

`message.delete` is emitted when a protocol message of type `REVOKE` is
received, or when a message update carries the `REVOKE` stub type. The key is
the revoked message key when present, otherwise the key of the update. `poll`
is emitted for the same update when it contains `pollUpdates`; a single update
can produce both events. `message.receipt` is emitted once per receipt entry.

## Group and call events

| Event           | Payload               | Source                                  |
| --------------- | --------------------- | --------------------------------------- |
| `group.add`     | `GroupContext`        | `group-participants.update`, action `add` |
| `group.remove`  | `GroupContext`        | action `remove`                         |
| `group.promote` | `GroupContext`        | action `promote`                        |
| `group.demote`  | `GroupContext`        | action `demote`                         |
| `group.request` | `GroupRequestContext` | `group.join-request`                    |
| `caller`        | `WACallEvent`         | `call`                                  |

Other participant actions are ignored. The `call` event carries an array, and
one `caller` event is emitted per call.

## Presence and identity

| Event             | Payload                | Source               |
| ----------------- | ---------------------- | -------------------- |
| `presence.update` | `PresenceUpdateContext` | `presence.update`    |
| `lid-mapping`     | `LIDMapping`           | `lid-mapping.update` |

## Listener examples

```js
// connection
client.on('ready', () => console.log('online'))
client.on('pairing', (code) => console.log('pair with', code))
client.on('qr', (qr) => console.log('scan', qr))
client.on('error', (error) => console.error(error))
```

```js
// messages
client.on('message', async (m) => {
   if (m.body === 'ping') await m.reply('pong')
})
client.on('stories', (m) => console.log('status from', m.sender))
client.on('message.delete', ({ chat, sender }) => console.log('deleted in', chat, 'by', sender))
client.on('message.receipt', ({ key, receipt }) => console.log(key.id, receipt))
client.on('poll', ({ chat, updates }) => console.log('poll update in', chat, updates))
```

```js
// groups and calls
client.on('group.add', ({ chat, author, participants }) => {
   console.log(author, 'added', participants.length, 'participant(s) to', chat)
})
client.on('group.request', ({ chat, participant, action, method }) => {
   console.log(participant, action, method, chat)
})
client.on('caller', (call) => console.log(call))
```

```js
// presence and identity
client.on('presence.update', ({ id, presences }) => console.log(id, presences))
client.on('lid-mapping', ({ pn, lid }) => console.log(pn, 'is', lid))
```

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
   receipt: MessageUserReceipt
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

interface PresenceUpdateContext {
   id: string
   presences: Record<string, PresenceData>
}

type CallerContext = WACallEvent
type LidMappingContext = LIDMapping
```

`MessageContext` is the normalized message interface and is exported from the
package root along with these interfaces. The remaining types (`WAMessageKey`,
`MessageUserReceipt`, `GroupParticipant`, `RequestJoinAction`,
`RequestJoinMethod`, `proto.IPollUpdate`, `PresenceData`, `WACallEvent` and
`LIDMapping`) come from Baileys.

## Ordering and error behavior

- Events are emitted synchronously as Baileys delivers them, and listeners run
  in registration order, as with any `EventEmitter`.
- The client registers its own `message` listener to run plugins. It starts the
  executor without awaiting it, so a slow plugin does not block later
  listeners.
- Events are not buffered or replayed. A listener registered after an event
  was emitted does not receive it.
- An exception thrown by your listener propagates through `emit` like any
  Node event. Wrap your own handler in `try`/`catch` if it can fail.
- The `error` event is emitted only when a listener exists; otherwise the
  client logs the error to the console. Errors inside plugin handlers are
  caught by the executor and reported in the chat (see
  [Plugins](./plugins.md)), not emitted as `error`.
- Event mapping is attached once the socket exists. Before that, `client.ev`
  throws `NOT_CONNECTED`.

## Raw Baileys events

`client.ev` is the same emitter the semantic mapping listens on, so raw
listeners coexist with the mapped events:

```js
client.ev.on('messages.upsert', (update) => console.log(update))
client.ev.on('groups.update', (update) => console.log(update))
```

`client.sock` is the underlying `WASocket` and may be undefined before a
connection; `client.socket` returns the same value but throws
`NOT_CONNECTED` when no socket exists. See the Baileys documentation for the
full list of raw events.
