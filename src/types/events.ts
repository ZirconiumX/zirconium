import type {
   GroupParticipant,
   LIDMapping,
   MessageUserReceipt,
   PresenceData,
   RequestJoinAction,
   RequestJoinMethod,
   WACallEvent,
   WAMessageKey,
   proto
} from 'baileys'

export interface MessageDeleteContext {
   key: WAMessageKey
   chat: string
   sender: string
   fromMe: boolean
   isGroup: boolean
}

export interface MessageReceiptContext {
   key: WAMessageKey
   receipt: MessageUserReceipt
}

export interface GroupContext {
   chat: string
   author: string
   participants: GroupParticipant[]
}

export interface GroupRequestContext {
   chat: string
   author: string
   participant: string
   action: RequestJoinAction
   method: RequestJoinMethod
}

export interface PollUpdateContext {
   key: WAMessageKey
   chat: string
   sender: string
   updates: proto.IPollUpdate[]
}

export interface PresenceUpdateContext {
   id: string
   presences: Record<string, PresenceData>
}

export type CallerContext = WACallEvent
export type LidMappingContext = LIDMapping
