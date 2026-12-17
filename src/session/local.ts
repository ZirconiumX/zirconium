import { randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { SessionStore } from './types.js'
import { jsonReplacer, jsonReviver } from './codec.js'

/**
 * Mirror of Baileys' multi-file naming so a session folder stays compatible.
 */
const fixFileName = (file: string): string =>
   file.replace(/\//g, '__').replace(/\\/g, '__').replace(/:/g, '-')

const queues = new Map<string, Promise<void>>()

/**
 * Serialize async work per key so concurrent writes cannot clobber each other.
 */
function enqueue<T>(key: string, task: () => Promise<T>): Promise<T> {
   const previous = queues.get(key) ?? Promise.resolve()
   const result = previous.then(task)
   const tail = result.then(
      () => undefined,
      () => undefined
   )
   queues.set(key, tail)
   void tail.finally(() => {
      if (queues.get(key) === tail) queues.delete(key)
   })
   return result
}

/**
 * File-per-key session store, compatible with Baileys' multi-file layout.
 */
export class LocalSessionStore implements SessionStore {
   readonly directory: string

   constructor(directory: string) {
      this.directory = resolve(directory)
   }

   private file(key: string): string {
      return join(this.directory, `${fixFileName(key)}.json`)
   }

   async read(key: string): Promise<unknown | null> {
      try {
         const raw = await readFile(this.file(key), 'utf-8')
         return JSON.parse(raw, jsonReviver)
      } catch (error) {
         if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
         throw error
      }
   }

   async write(key: string, value: unknown): Promise<void> {
      const target = this.file(key)
      const directory = this.directory
      await enqueue(target, async () => {
         await mkdir(directory, { recursive: true })
         const temporary = `${target}.${randomUUID()}.tmp`
         await writeFile(temporary, JSON.stringify(value, jsonReplacer), 'utf-8')
         await rename(temporary, target)
      })
   }

   async delete(key: string): Promise<void> {
      const target = this.file(key)
      await enqueue(target, async () => {
         try {
            await unlink(target)
         } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
         }
      })
   }

   /**
    * Yield the ids stored for a Signal key type by listing the session folder.
    *
    * Ids containing characters rewritten by {@link fixFileName} (for example
    * `/`) are returned in their file-safe form.
    */
   async *listIds(type: string): AsyncIterable<string> {
      const prefix = `${fixFileName(type)}-`
      let entries: string[]
      try {
         entries = await readdir(this.directory)
      } catch (error) {
         if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
         throw error
      }
      for (const filename of entries) {
         if (!filename.startsWith(prefix) || !filename.endsWith('.json')) continue
         yield filename.slice(prefix.length, -'.json'.length)
      }
   }

   async clear(): Promise<void> {
      await rm(this.directory, { recursive: true, force: true })
   }
}
