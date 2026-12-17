import { defineConfig } from 'tsup'

export default defineConfig({
   entry: [
      'src/index.ts',
      'src/plugins/index.ts',
      'src/session/index.ts',
      'src/messaging/index.ts'
   ],
   format: ['esm'],
   dts: true,
   clean: true,
   sourcemap: true,
   target: 'node20'
})
