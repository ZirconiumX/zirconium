export const run = {
   usage: ['groupinfo'],
   category: 'group',
   description: 'Show the group subject, description and member count',
   group: true,
   async: async (m, { client }) => {
      try {
         const metadata = await client.sock.groupMetadata(m.chat)
         const members = metadata.participants?.length ?? 0
         await client.reply(
            m.chat,
            `*Subject:* ${metadata.subject}\n*Members:* ${members}\n*Description:* ${metadata.desc || 'No description'}`,
            m
         )
      } catch (error) {
         console.error(error)
         await client.reply(m.chat, 'Failed to read the group metadata.', m)
      }
   },
   error: false
}
