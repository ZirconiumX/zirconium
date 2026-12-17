import { describe, expect, it } from 'vitest'
import * as zirconium from '../src/index.js'

describe('public API', () => {
   it('exposes a stable set of runtime exports', () => {
      expect(Object.keys(zirconium).sort()).toMatchSnapshot()
   })
})
