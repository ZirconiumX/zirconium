export const run = {
   usage: ['ping'],
   category: 'example',
   description: 'Check the bot is alive',
   async: async (m, { client }) => {
      const started = Date.now()
      await client.sendProgress(m.chat, `Pong! ${Date.now() - started} ms`, m, {
         steps: 3,
         interval: 150
      })
   }
}
