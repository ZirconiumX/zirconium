/**
 * JSON codec compatible with Baileys' BufferJSON, so session files written by
 * Zirconium can be read by Baileys (and vice versa).
 */
export function jsonReplacer(_key: string, value: unknown): unknown {
   if (
      Buffer.isBuffer(value) ||
      value instanceof Uint8Array ||
      (value as { type?: string } | null)?.type === 'Buffer'
   ) {
      const data = (value as { data?: ArrayLike<number> }).data ?? (value as Uint8Array)
      return { type: 'Buffer', data: Buffer.from(data).toString('base64') }
   }
   return value
}

export function jsonReviver(_key: string, value: unknown): unknown {
   if (
      typeof value === 'object' &&
      value !== null &&
      (value as { type?: string }).type === 'Buffer'
   ) {
      const data = (value as { data?: string | number[] }).data
      return typeof data === 'string' ? Buffer.from(data, 'base64') : Buffer.from(data ?? [])
   }
   if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const keys = Object.keys(value)
      if (keys.length > 0 && keys.every((key) => !Number.isNaN(parseInt(key, 10)))) {
         const values = Object.values(value)
         if (values.every((item) => typeof item === 'number')) return Buffer.from(values)
      }
   }
   return value
}
