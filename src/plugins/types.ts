import type { Client } from '../core/client.js'
import type { MessageContext } from '../types/message.js'

export interface Plugin {
   /** Command aliases. A plugin without usage runs on every message. */
   usage?: string | string[]
   category?: string
   async?: (m: MessageContext, ctx: PluginContext) => unknown
   before?: (m: MessageContext, ctx: PluginContext) => unknown
   after?: (m: MessageContext, ctx: PluginContext) => unknown
   /** false keeps errors out of the chat (they are only logged). */
   error?: boolean
   /** Group chats only. */
   group?: boolean
   /** Private chats only. */
   private?: boolean
   owner?: boolean
   /** Only messages sent by the bot itself. */
   bot?: boolean
   /** true costs 1 limit, a number costs that amount. */
   limit?: boolean | number
   /** Cooldown in seconds per sender. */
   cooldown?: number
   /** Hide from generated menus. */
   hidden?: boolean
   description?: string
}

export interface PluginContext {
   client: Client
   m: MessageContext
   body: string
   prefix: string
   command: string | null
   args: string[]
   text: string
   plugins: Plugin[]
   commands: string[]
   setting: Record<string, unknown>
   [key: string]: unknown
}
