import { createHash } from 'node:crypto'
import type { WAMessage, WASocket } from 'baileys'
import { getBuffer } from '../core/utils.js'
import { quotedOf, type QuotedLike } from './quote.js'
import { relayContent } from './relay.js'

export interface PollOption {
   name: string
   /** Image for image polls (path, URL or Buffer). */
   image?: string | Buffer
}

export interface PollOptions {
   options: (string | PollOption)[]
   multiselect?: boolean
}

/**
 * Send a poll. When options carry images, an image poll is sent and each
 * option image is attached to the poll.
 */
export async function sendPoll(
   sock: WASocket,
   chat: string,
   name: string,
   { options, multiselect }: PollOptions,
   m?: QuotedLike
): Promise<WAMessage | undefined> {
   const values = options.map(option => (typeof option === 'string' ? option : option.name))
   const images = options.map(option => (typeof option === 'string' ? undefined : option.image))
   const quoted = quotedOf(m)
   const sendOptions = quoted ? { quoted } : {}
   const selectableCount = multiselect ? values.length : 1

   if (!images.some(Boolean)) {
      return sock.sendMessage(
         chat,
         { poll: { name, values, selectableCount } },
         sendOptions
      )
   }

   const hashes = await Promise.all(
      images.map(async image =>
         createHash('sha256')
            .update(image ? await getBuffer(image) : Buffer.alloc(0))
            .digest()
      )
   )
   const poll = await sock.sendMessage(
      chat,
      {
         poll: {
            name,
            values,
            selectableCount,
            contentType: 'IMAGE',
            optionImageHashes: hashes
         }
      },
      sendOptions
   )
   if (!poll) return poll
   for (let index = 0; index < images.length; index++) {
      const image = images[index]
      if (!image) continue
      await sock.sendMessage(chat, {
         image: await getBuffer(image),
         caption: values[index],
         association: { type: 'MEDIA_POLL', parent: poll.key }
      })
   }
   return poll
}

export interface PollResult {
   name: string
   votes: { name: string, count: number }[]
}

/**
 * Send a poll result snapshot.
 */
export function pollResult(
   sock: WASocket,
   chat: string,
   result: PollResult,
   m?: QuotedLike
): Promise<WAMessage> {
   return relayContent(
      sock,
      chat,
      {
         pollResultSnapshotMessage: {
            name: result.name,
            pollVotes: result.votes.map(vote => ({
               optionName: vote.name,
               optionVoteCount: vote.count
            }))
         }
      },
      m
   )
}
