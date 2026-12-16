// Non-command plugin: runs on every message that is not a command.
export const run = {
   async: async (m, { client, body }) => {
      if (/^thanks?$/i.test(body)) await client.reply(m.chat, 'You are welcome!', m)
   }
}
