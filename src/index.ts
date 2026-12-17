export { Client } from './core/client.js'
export type { ClientEvents, ClientSocketOptions } from './core/client.js'
export { Config } from './core/config.js'
export { resolveEngine } from './core/engine.js'
export { ZirconiumError } from './core/errors.js'
export type { ZirconiumErrorCode } from './core/errors.js'
export { createSession } from './session/index.js'
export type { SessionHandle } from './session/index.js'
export { LocalSessionStore } from './session/local.js'
export { MongoSessionStore } from './session/mongo.js'
export { MySqlSessionStore } from './session/mysql.js'
export { PostgresSessionStore } from './session/postgres.js'
export { RedisSessionStore } from './session/redis.js'
export { SqliteSessionStore } from './session/sqlite.js'
export { attachEvents } from './message/events.js'
export { serializeMessage } from './message/serialize.js'
export type { SerializeOptions } from './message/serialize.js'
export { loadPlugins } from './plugins/loader.js'
export type { LoaderOptions } from './plugins/loader.js'
export { PluginRegistry } from './plugins/registry.js'
export { executePlugins } from './plugins/executor.js'
export type { ExecutorOptions, LimitStore } from './plugins/executor.js'
export * as Utils from './core/utils.js'

export type { Plugin, PluginContext } from './plugins/types.js'
export type {
   ModifyOptions,
   ProgressOptions,
   QuotedLike,
   TextOptions
} from './messaging/text.js'
export type { AlbumItem, SendFileOptions } from './messaging/media/index.js'
export type { SendStickerOptions } from './messaging/sticker.js'
export type { ContactInfo, OrgInfo } from './messaging/contact.js'
export type { GroupStatusContent, GroupStatusOptions } from './messaging/group.js'
export type {
   CarouselCard,
   IAMessageOptions,
   RawButton,
   ReplyButtonOptions
} from './messaging/interactive/index.js'
export type { MetaOptions, MetaPost, MetaProduct, MetaReel, MetaSection } from './messaging/meta.js'
export type { PollOption, PollOptions, PollResult } from './messaging/poll.js'

export type { Engine } from './core/engine.js'
export type {
   CallerContext,
   GroupContext,
   GroupRequestContext,
   LidMappingContext,
   MessageDeleteContext,
   MessageReceiptContext,
   PollUpdateContext,
   PresenceUpdateContext
} from './types/events.js'
export type { ConnectionOpts, PairingOptions, StealthDevice } from './types/options.js'
export type { SessionOptions, SessionStore, SessionType } from './session/types.js'
export type { MediaKind, MessageContext, ReplyOptions } from './types/message.js'
