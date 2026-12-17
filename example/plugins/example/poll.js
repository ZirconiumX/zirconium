export const run = {
   usage: ['poll'],
   category: 'example',
   description: 'Send a demo poll (separate options with |)',
   async: async (m, { client, text }) => {
      const options = text
         ? text
              .split('|')
              .map((option) => option.trim())
              .filter(Boolean)
         : ['Yes', 'No']
      await client.sendPoll(m.chat, 'Do you like Zirconium?', { options }, m)
   }
}
