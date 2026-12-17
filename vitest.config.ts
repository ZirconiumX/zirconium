import { defineConfig } from 'vitest/config'

export default defineConfig({
   test: {
      coverage: {
         provider: 'v8',
         reporter: ['text', 'html'],
         include: ['src/**/*.ts'],
         thresholds: {
            statements: 60,
            branches: 56,
            functions: 55,
            lines: 61
         }
      }
   }
})
