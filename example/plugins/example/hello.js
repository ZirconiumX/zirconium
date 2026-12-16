export const run = {
   usage: ['hello'],
   category: 'example',
   description: 'Say hello',
   async: async (m, { client }) => {
      try {
         await client.reply(m.chat, `Hello, ${m.pushName || 'there'}!`, m)
      } catch (error) {
         console.error(error)
         await client.reply(m.chat, 'Something went wrong.', m)
      }
   },
   error: false
}
