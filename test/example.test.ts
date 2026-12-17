import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadPlugins } from '../src/plugins/loader.js'
import { PluginRegistry } from '../src/plugins/registry.js'

describe('example bot', () => {
   it('ships loadable plugins', async () => {
      const registry = new PluginRegistry()
      const loaded = await loadPlugins(registry, {
         directory: join(process.cwd(), 'example', 'plugins')
      })
      expect(loaded.length).toBeGreaterThan(0)
      expect(registry.has('hello')).toBe(true)
      expect(registry.has('menu')).toBe(true)
      expect(registry.has('sticker')).toBe(true)
      expect(registry.nonCommand.length).toBeGreaterThan(0)
   })

   it('only contains ESM plugin files', async () => {
      const entries = await readdir(join(process.cwd(), 'example', 'plugins'), {
         recursive: true,
         withFileTypes: true
      })
      for (const entry of entries) {
         if (entry.isFile()) expect(entry.name).toMatch(/\.(js|mjs)$/)
      }
   })
})
