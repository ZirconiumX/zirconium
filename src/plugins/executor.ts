import { jidDecode } from 'baileys'
import { Config } from '../core/config.js'
import type { Client } from '../core/client.js'
import type { MessageContext } from '../types/message.js'
import type { Plugin, PluginContext } from './types.js'
import type { PluginRegistry } from './registry.js'

/**
 * Simple limit backend the bot can provide (database, cache, ...).
 */
export interface LimitStore {
   get(id: string): number | Promise<number>
   set(id: string, value: number): void | Promise<void>
}

export interface ExecutorOptions {
   client: Client
   registry: PluginRegistry
   prefixes?: string[]
   owner?: string | string[]
   limits?: LimitStore
   isOwner?: (m: MessageContext) => boolean
}

const cooldowns = new WeakMap<Plugin, Map<string, number>>()

export function isOwner(m: MessageContext, owners: string | string[]): boolean {
   const list = Array.isArray(owners) ? owners : [owners]
   const candidates = [m.sender, m.key.participantAlt, m.key.remoteJidAlt].filter(
      (jid): jid is string => Boolean(jid)
   )
   const numbers = candidates
      // jidDecode strips the device suffix; fall back to the local part for non-JIDs.
      .map(jid => jidDecode(jid)?.user ?? jid.split('@')[0]?.split(':')[0])
      .filter((user): user is string => Boolean(user))
   return list.some(owner => {
      const number = String(owner).replace(/\D/g, '')
      return number.length > 0 && numbers.includes(number)
   })
}

async function passesGuards(
   plugin: Plugin,
   m: MessageContext,
   options: ExecutorOptions
): Promise<boolean> {
   if (plugin.group && !m.isGroup) return false
   if (plugin.private && m.isGroup) return false
   if (plugin.bot && !m.fromMe) return false
   if (plugin.owner && !(options.isOwner?.(m) ?? isOwner(m, options.owner ?? Config.owner))) {
      return false
   }

   if (plugin.cooldown && plugin.cooldown > 0) {
      const perSender = cooldowns.get(plugin) ?? new Map<string, number>()
      cooldowns.set(plugin, perSender)
      const now = Date.now()
      const last = perSender.get(m.sender) ?? 0
      if (now - last < plugin.cooldown * 1000) return false
      perSender.set(m.sender, now)
   }

   if (plugin.limit && options.limits) {
      const cost = typeof plugin.limit === 'number' ? plugin.limit : 1
      const current = await options.limits.get(m.sender)
      if (current < cost) return false
      await options.limits.set(m.sender, current - cost)
   }

   return true
}

function buildContext(
   m: MessageContext,
   plugin: Plugin,
   prefix: string,
   command: string | null,
   args: string[],
   text: string,
   options: ExecutorOptions
): PluginContext {
   return {
      ...options.client.context,
      client: options.client,
      m,
      body: m.body,
      prefix,
      command,
      args,
      text,
      plugins: [plugin],
      commands: options.registry.commandNames,
      setting: options.client.setting
   }
}

async function runPlugin(
   plugin: Plugin,
   m: MessageContext,
   ctx: PluginContext,
   options: ExecutorOptions
): Promise<unknown> {
   try {
      await plugin.before?.(m, ctx)
      const result = await plugin.async?.(m, ctx)
      await plugin.after?.(m, ctx)
      return result
   } catch (error) {
      options.client.logger.error(error as Error, '[zirconium] plugin error')
      if (plugin.error === false) return
      try {
         await m.reply(Config.error)
      } catch {}
   }
}

/**
 * Parse an incoming message and run the matching command plugin,
 * or the non-command plugins when nothing matches.
 */
export async function executePlugins(
   m: MessageContext,
   options: ExecutorOptions
): Promise<void> {
   const prefixes = options.prefixes?.length ? options.prefixes : Config.prefixes
   const first = m.body.charAt(0)
   const prefix = prefixes.includes(first) ? first : ''
   const raw = prefix ? m.body.slice(1) : m.body
   const [head = '', ...args] = raw.trim().split(/\s+/)
   const command = head.toLowerCase()
   const text = args.join(' ')
   const plugin = prefix ? options.registry.get(command) : undefined

   if (!plugin) {
      for (const nonCommand of options.registry.nonCommand) {
         const context = buildContext(m, nonCommand, '', null, [], m.body, options)
         const result = await runPlugin(nonCommand, m, context, options)
         if (result === false) break
      }
      return
   }

   if (!(await passesGuards(plugin, m, options))) return
   const context = buildContext(m, plugin, prefix, command, args, text, options)
   await runPlugin(plugin, m, context, options)
}
