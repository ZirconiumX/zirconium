import { defineConfig } from 'vitest/config'

export default defineConfig({
   test: {
      coverage: {
         provider: 'v8',
         reporter: ['text', 'html'],
         include: ['src/**/*.ts'],
         thresholds: {
            statements: 68,
            branches: 65,
            functions: 58,
            lines: 70
         }
      }
   }
})
