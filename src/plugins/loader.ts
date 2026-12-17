import type { Dirent } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Logger } from 'pino'
import type { PluginRegistry } from './registry.js'
import type { Plugin } from './types.js'

const EXTENSIONS = ['.js', '.mjs']

/**
 * ESM module URL for a plugin file. In debug mode a timestamp is appended so
 * an edited plugin is imported again instead of served from the module cache.
 */
export function pluginUrl(file: string, debug = false): string {
   return pathToFileURL(file).href + (debug ? `?t=${Date.now()}` : '')
}

export interface LoaderOptions {
   directory: string
   /** Adds cache busting so edited plugins are re-imported. */
   debug?: boolean
   logger?: Logger
}

async function* walk(directory: string): AsyncGenerator<string> {
   let entries: Dirent[]
   try {
      entries = await readdir(directory, { withFileTypes: true })
   } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
   }
   for (const entry of entries) {
      const full = join(directory, entry.name)
      if (entry.isDirectory()) yield* walk(full)
      else if (EXTENSIONS.includes(extname(entry.name))) yield full
   }
}

/**
 * Import every ESM plugin file under a directory into the registry.
 * Returns the list of loaded files.
 */
export async function loadPlugins(
   registry: PluginRegistry,
   options: LoaderOptions
): Promise<string[]> {
   const loaded: string[] = []
   for await (const file of walk(options.directory)) {
      const url = pluginUrl(file, options.debug)
      try {
         const module = (await import(url)) as { run?: Plugin | Plugin[] }
         if (!module.run) {
            options.logger?.warn(`[zirconium] no "run" export in ${file}`)
            continue
         }
         const entries = Array.isArray(module.run) ? module.run : [module.run]
         for (const plugin of entries) {
            if (!plugin || typeof plugin !== 'object') continue
            if (!plugin.async && !plugin.before && !plugin.after) continue
            registry.add(plugin)
         }
         loaded.push(file)
      } catch (error) {
         options.logger?.error(error as Error, `[zirconium] failed to load ${file}`)
      }
   }
   return loaded
}
