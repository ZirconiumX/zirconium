import { ZirconiumError } from '../core/errors.js'

/**
 * Import an optional adapter dependency with a helpful error when missing.
 */
export async function loadAdapter<T>(moduleName: string, packageName = moduleName): Promise<T> {
   try {
      return (await import(moduleName)) as T
   } catch (error) {
      throw new ZirconiumError(
         `The "${packageName}" package is required for this session type. Run: npm install ${packageName}`,
         'NO_SESSION',
         { cause: error }
      )
   }
}

/**
 * Ensure the session backend has a connection string.
 */
export function assertConfig(config: unknown, type: string): string {
   const value = typeof config === 'string' ? config.trim() : ''
   if (!value) {
      throw new ZirconiumError(
         `Session type "${type}" requires a connection string in create_session.config.`,
         'NO_SESSION'
      )
   }
   return value
}

/**
 * Namespaced key used by every adapter.
 */
export function sessionKey(prefix: string, key: string): string {
   return `${prefix}:${key}`
}

/**
 * Escape LIKE wildcards so a prefix is matched literally.
 */
export function escapeLike(value: string): string {
   return value.replace(/[\\%_]/g, (character) => `\\${character}`)
}
