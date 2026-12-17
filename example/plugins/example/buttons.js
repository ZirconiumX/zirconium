export const run = {
   usage: ['buttons'],
   category: 'example',
   description: 'Send an interactive message with native flow buttons',
   async: async (m, { client }) => {
      await client.sendIAMessage(
         m.chat,
         [
            {
               name: 'quick_reply',
               buttonParamsJson: JSON.stringify({ display_text: 'Ping', id: '.ping' })
            },
            {
               name: 'quick_reply',
               buttonParamsJson: JSON.stringify({ display_text: 'Menu', id: '.menu' })
            }
         ],
         m,
         { header: 'Zirconium', content: 'Interactive example', footer: '© Zirconium' }
      )
   }
}
