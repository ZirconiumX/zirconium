import { readFile } from 'node:fs/promises'
import { fileTypeFromBuffer } from 'file-type'

/**
 * Wait for the given number of milliseconds.
 */
export function sleep(ms: number): Promise<void> {
   return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Format a byte count into a human readable size.
 */
export function sizeFormat(bytes: number): string {
   if (!Number.isFinite(bytes) || bytes < 0) throw new RangeError('bytes must be a positive number')
   if (bytes < 1024) return `${bytes} B`
   const units = ['KB', 'MB', 'GB', 'TB']
   let value = bytes
   let unit = 'B'
   for (const next of units) {
      if (value < 1024) break
      value /= 1024
      unit = next
   }
   return `${value.toFixed(2)} ${unit}`
}

/**
 * Pick a random element from an array.
 */
export function random<T>(items: readonly T[]): T {
   const item = items[Math.floor(Math.random() * items.length)]
   if (item === undefined) throw new TypeError('Cannot pick from an empty array')
   return item
}

/**
 * Check whether a string is an HTTP(S) URL.
 */
export function isUrl(value: string): boolean {
   return /^https?:\/\//i.test(value)
}

/**
 * Resolve a path, URL, or Buffer into a Buffer.
 */
export async function getBuffer(source: string | Buffer): Promise<Buffer> {
   if (Buffer.isBuffer(source)) return source
   if (isUrl(source)) {
      const response = await fetch(source)
      if (!response.ok)
         throw new Error(`Failed to fetch ${source}: ${response.status} ${response.statusText}`)
      return Buffer.from(await response.arrayBuffer())
   }
   return readFile(source)
}

/**
 * Detect the MIME type of a Buffer.
 */
export async function mimeOf(buffer: Buffer): Promise<string | undefined> {
   return (await fileTypeFromBuffer(buffer))?.mime
}
