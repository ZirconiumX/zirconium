import { describe, expect, it } from 'vitest'
import { Config } from '../../src/core/config.js'
import { isUrl, sizeFormat } from '../../src/core/utils.js'

describe('Config', () => {
   it('ships default prefixes', () => {
      expect(Config.prefixes).toContain('.')
   })
})

describe('Utils', () => {
   it('formats sizes', () => {
      expect(sizeFormat(512)).toBe('512 B')
      expect(sizeFormat(1536)).toBe('1.50 KB')
   })

   it('detects urls', () => {
      expect(isUrl('https://example.com')).toBe(true)
      expect(isUrl('./file.jpg')).toBe(false)
   })
})
