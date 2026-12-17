export const run = {
   usage: ['menu', 'help'],
   category: 'main',
   description: 'List available commands',
   async: async (m, { client }) => {
      const sections = [...client.plugins.categories.entries()].map(([category, plugins]) => {
         const commands = plugins.flatMap((plugin) =>
            Array.isArray(plugin.usage) ? plugin.usage : plugin.usage ? [plugin.usage] : []
         )
         const visible = commands.filter(
            (command) => !plugins.find((p) => p.usage === command)?.hidden
         )
         return `*${category.toUpperCase()}*\n${[...new Set(visible)].map((command) => `- ${command}`).join('\n')}`
      })
      await client.reply(m.chat, sections.join('\n\n') || 'No plugins loaded.', m)
   }
}
