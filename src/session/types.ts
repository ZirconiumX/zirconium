export type SessionType = 'local' | 'mongo' | 'postgres' | 'mysql' | 'sqlite' | 'redis'

/**
 * Key-value storage contract used by session adapters.
 */
export interface SessionStore {
   read(key: string): Promise<unknown | null>
   write(key: string, value: unknown): Promise<void>
   delete(key: string): Promise<void>
   clear(): Promise<void>
   /**
    * Yield the ids stored for a Signal key type.
    *
    * Keys are stored as `${session}:${type}-${id}`, so each yielded id is the
    * part after that prefix. Optional because not every backend can enumerate
    * keys efficiently.
    */
   listIds?(type: string): AsyncIterable<string>
}

export interface SessionOptions {
   /** Storage backend. */
   type: SessionType
   /** Session name, used as the folder name or key prefix. */
   session: string
   /** Connection string or adapter specific configuration. */
   config?: unknown
   number?: string | number
   owner?: string | number
}
