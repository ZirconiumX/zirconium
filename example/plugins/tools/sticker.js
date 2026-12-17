export const run = {
   usage: ['sticker', 's'],
   category: 'tools',
   description: 'Turn a quoted image or video into a sticker',
   async: async (m, { client }) => {
      try {
         if (!m.quoted?.isMedia) {
            await client.reply(m.chat, 'Quote an image, video, gif or sticker first.', m)
            return
         }
         const buffer = await m.quoted.download()
         await client.sendSticker(m.chat, buffer, m, {
            packname: 'Zirconium',
            author: 'Example bot'
         })
      } catch (error) {
         console.error(error)
         await client.reply(m.chat, 'Failed to create the sticker.', m)
      }
   },
   error: false
}
