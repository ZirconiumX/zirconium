export const run = {
   usage: ['setlimit'],
   category: 'owner',
   description: 'Set a user limit: setlimit <number> or setlimit @user <number>',
   owner: true,
   limit: false,
   async: async (m, { client, db, args, prefix }) => {
      const mentioned = m.mentionedJid?.[0]
      const raw = mentioned ? args[1] : args[0]
      const value = Number(raw)
      if (!raw || !Number.isInteger(value) || value < 0) {
         await client.reply(
            m.chat,
            `Usage:\n${prefix}setlimit <number>\n${prefix}setlimit @user <number>`,
            m
         )
         return
      }
      const target = mentioned ?? m.sender
      db.set(`limits.${target}`, value)
      const label = mentioned ? `@${mentioned.split('@')[0]}` : 'you'
      await client.reply(
         m.chat,
         `Limit for ${label} set to ${value}.`,
         m,
         mentioned ? { mentions: [mentioned] } : undefined
      )
   }
}
