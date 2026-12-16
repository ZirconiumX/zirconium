import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

/**
 * Tiny JSON database for the example bot.
 * The library itself does not include a database.
 */
export class Database {
   #data = {}
   #file

   constructor(file) {
      this.#file = file
   }

   async init() {
      try {
         this.#data = JSON.parse(await readFile(this.#file, 'utf-8'))
      } catch {
         this.#data = {}
      }
      return this
   }

   get(key, fallback) {
      const value = key.split('.').reduce((current, part) => current?.[part], this.#data)
      return value ?? fallback
   }

   set(key, value) {
      const parts = key.split('.')
      const last = parts.pop()
      let current = this.#data
      for (const part of parts) {
         if (typeof current[part] !== 'object' || current[part] === null) current[part] = {}
         current = current[part]
      }
      current[last] = value
      void this.save()
   }

   async save() {
      await mkdir(dirname(this.#file), { recursive: true })
      await writeFile(this.#file, JSON.stringify(this.#data, null, 3), 'utf-8')
   }
}
