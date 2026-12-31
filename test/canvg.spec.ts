import path from 'path'
import { promises as fs } from 'fs'
import { DOMParser } from '@xmldom/xmldom'
import * as canvas from 'canvas'
import fetch from 'node-fetch'
import { Canvg, presets } from '../src'

const preset = presets.node({
  DOMParser,
  canvas,
  fetch
})

describe('Canvg', () => {
  describe('render', () => {
    it('should render twice without deadlock', async () => {
      const svg = await fs.readFile(path.join(__dirname, 'svgs/favicon.svg'), 'utf8')
      const c = preset.createCanvas(1280, 720) as canvas.Canvas
      const ctx = c.getContext('2d')
      const canvg = Canvg.fromString(ctx, svg, preset)

      await canvg.render()
      await canvg.render()
    }, 200)

    it('should stop fetching a self-referential nested SVG', async () => {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">'
        + '<image href="self.svg" width="100" height="100"/></svg>'
      let fetches = 0
      const selfPreset = presets.node({
        DOMParser,
        canvas,
        fetch: async () => {
          fetches++

          return {
            text: async () => svg
          } as Response
        }
      })
      const c = selfPreset.createCanvas(100, 100) as canvas.Canvas
      const ctx = c.getContext('2d')
      const canvg = Canvg.fromString(ctx, svg, selfPreset)

      await canvg.render()

      // Give any unbounded cascade a chance to run away.
      await new Promise(resolve => setTimeout(resolve, 500))

      expect(fetches).toBeGreaterThan(1)
      expect(fetches).toBeLessThanOrEqual(5)
    }, 5000)
  })
})
