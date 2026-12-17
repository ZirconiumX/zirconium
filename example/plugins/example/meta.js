export const run = {
   usage: ['meta'],
   category: 'example',
   description: 'Send a rich response message',
   async: async (m, { client }) => {
      await client.sendMetaMsg(
         m.chat,
         [
            { text: 'Rich response example' },
            { code: { language: 'javascript', code: 'const answer = 42' } },
            { table: { title: 'Data', headers: ['Key', 'Value'], rows: [['answer', '42']] } }
         ],
         m,
         { title: 'Zirconium' }
      )
   }
}
