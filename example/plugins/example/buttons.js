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
               name: 'cta_url',
               buttonParamsJson: JSON.stringify({
                  display_text: 'Repository',
                  url: 'https://github.com/ZirconiumX/zirconium'
               })
            }
         ],
         m,
         { header: 'Zirconium', content: 'Interactive example', footer: '© Zirconium' }
      )
   }
}
