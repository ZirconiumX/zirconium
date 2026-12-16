import type { Plugin } from '../types/plugin.js'

function usagesOf(plugin: Plugin): string[] {
   if (!plugin.usage) return []
   const list = Array.isArray(plugin.usage) ? plugin.usage : [plugin.usage]
   return list.map(usage => usage.trim().toLowerCase()).filter(Boolean)
}

/**
 * In-memory index of loaded plugins.
 */
export class PluginRegistry {
   readonly commands = new Map<string, Plugin>()
   readonly categories = new Map<string, Plugin[]>()
   readonly list: Plugin[] = []
   readonly nonCommand: Plugin[] = []

   add(plugin: Plugin): void {
      const usages = usagesOf(plugin)
      if (usages.length === 0) {
         this.nonCommand.push(plugin)
         return
      }
      for (const usage of usages) this.commands.set(usage, plugin)
      this.list.push(plugin)
      const category = plugin.category ?? 'other'
      const bucket = this.categories.get(category) ?? []
      bucket.push(plugin)
      this.categories.set(category, bucket)
   }

   get(command: string): Plugin | undefined {
      return this.commands.get(command.toLowerCase())
   }

   has(command: string): boolean {
      return this.commands.has(command.toLowerCase())
   }

   get commandNames(): string[] {
      return [...this.commands.keys()]
   }

   get size(): number {
      return this.commands.size
   }

   clear(): void {
      this.commands.clear()
      this.categories.clear()
      this.list.length = 0
      this.nonCommand.length = 0
   }
}
