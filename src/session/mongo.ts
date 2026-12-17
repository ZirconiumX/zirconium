import type { SessionStore } from './types.js'
import { assertConfig, loadAdapter, sessionKey } from './adapter.js'

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

interface MongoCursor {
   toArray(): Promise<{ _id: string }[]>
}

interface MongoCollection {
   findOne(filter: object): Promise<{ value?: unknown } | null>
   find(filter: object): MongoCursor
   updateOne(filter: object, update: object, options: object): Promise<unknown>
   deleteOne(filter: object): Promise<unknown>
   deleteMany(filter: object): Promise<unknown>
}

interface MongoDatabase {
   collection(name: string): MongoCollection
}

interface MongoClient {
   connect(): Promise<unknown>
   db(): MongoDatabase
}

type MongoModule = { MongoClient: new (url: string) => MongoClient }

/**
 * MongoDB session store (one document per key).
 */
export class MongoSessionStore implements SessionStore {
   private constructor(
      private readonly collection: MongoCollection,
      private readonly prefix: string
   ) {}

   static async create(config: string, session: string): Promise<MongoSessionStore> {
      const url = assertConfig(config, 'mongo')
      const { MongoClient } = await loadAdapter<MongoModule>('mongodb')
      const client = new MongoClient(url)
      await client.connect()
      return new MongoSessionStore(client.db().collection('zirconium_sessions'), session)
   }

   async read(key: string): Promise<unknown | null> {
      const document = await this.collection.findOne({ _id: sessionKey(this.prefix, key) })
      return document?.value ?? null
   }

   async write(key: string, value: unknown): Promise<void> {
      await this.collection.updateOne(
         { _id: sessionKey(this.prefix, key) },
         { $set: { value } },
         { upsert: true }
      )
   }

   async delete(key: string): Promise<void> {
      await this.collection.deleteOne({ _id: sessionKey(this.prefix, key) })
   }

   async *listIds(type: string): AsyncIterable<string> {
      const prefix = `${sessionKey(this.prefix, type)}-`
      const cursor = this.collection.find({
         _id: { $regex: `^${escapeRegex(sessionKey(this.prefix, type))}-` }
      })
      for (const document of await cursor.toArray()) {
         yield document._id.slice(prefix.length)
      }
   }

   async clear(): Promise<void> {
      await this.collection.deleteMany({
         _id: { $regex: `^${escapeRegex(this.prefix)}:` }
      })
   }
}
