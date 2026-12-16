export const run = {
   usage: ['limit'],
   category: 'user',
   description: 'Show the remaining limit (costs 1)',
   limit: true,
   async: async (m, { client, db, setting }) => {
      const remaining = db.get(`limits.${m.sender}`, 15)
      await client.reply(m.chat, `Remaining limit: ${remaining}\nHeader: ${setting.header}`, m)
   }
}
