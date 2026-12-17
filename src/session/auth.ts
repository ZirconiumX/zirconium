import type { AuthenticationState, SignalDataSet, SignalDataTypeMap } from 'baileys'
import type { Engine } from '../core/engine.js'
import type { SessionStore } from './types.js'

/**
 * Build a Baileys AuthenticationState on top of any SessionStore.
 */
export async function useStoreAuthState(
   engine: Engine,
   store: SessionStore
): Promise<{ state: AuthenticationState; saveCreds: () => Promise<void> }> {
   const creds =
      ((await store.read('creds')) as AuthenticationState['creds'] | null) ?? engine.initAuthCreds()

   const keys: AuthenticationState['keys'] = {
      get: async <T extends keyof SignalDataTypeMap>(type: T, ids: string[]) => {
         const data: { [id: string]: SignalDataTypeMap[T] } = {}
         await Promise.all(
            ids.map(async (id) => {
               let value = (await store.read(`${type}-${id}`)) as SignalDataTypeMap[T] | null
               if (type === 'app-state-sync-key' && value) {
                  value = engine.proto.Message.AppStateSyncKeyData.create(
                     value as Record<string, unknown>
                  ) as unknown as SignalDataTypeMap[T]
               }
               data[id] = value as SignalDataTypeMap[T]
            })
         )
         return data
      },
      set: async (data: SignalDataSet) => {
         const tasks: Promise<void>[] = []
         for (const category in data) {
            const items = data[category as keyof SignalDataSet] as
               | Record<string, unknown>
               | undefined
            if (!items) continue
            for (const id in items) {
               const value = items[id]
               const key = `${category}-${id}`
               tasks.push(value ? store.write(key, value) : store.delete(key))
            }
         }
         await Promise.all(tasks)
      }
   }

   const listIds = store.listIds
   if (listIds) {
      keys.listIds = (type) => listIds.call(store, type)
   }

   const state: AuthenticationState = { creds, keys }

   return {
      state,
      saveCreds: () => store.write('creds', state.creds)
   }
}
