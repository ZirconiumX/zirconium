import { describe, expect, it } from 'vitest'
import * as zirconium from '../src/index.js'
import * as messaging from '../src/messaging/index.js'
import * as plugins from '../src/plugins/index.js'
import * as session from '../src/session/index.js'

describe('public API', () => {
   it('exposes a stable set of runtime exports', () => {
      expect(Object.keys(zirconium).sort()).toMatchSnapshot()
   })

   it('exposes a stable set of plugin entry exports', () => {
      expect(Object.keys(plugins).sort()).toMatchSnapshot()
   })

   it('exposes a stable set of session entry exports', () => {
      expect(Object.keys(session).sort()).toMatchSnapshot()
   })

   it('exposes a stable set of messaging entry exports', () => {
      expect(Object.keys(messaging).sort()).toMatchSnapshot()
   })
})
