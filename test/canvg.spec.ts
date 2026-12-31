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

    it.each([
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">' +
        '<use id="x" href="#x"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">' +
        '<g id="a"><use href="#b"/></g><g id="b"><use href="#a"/></g>' +
        '<use href="#a"/></svg>'
    ])('should not crash on a circular <use> reference', async (svg) => {
      const c = preset.createCanvas(100, 100) as canvas.Canvas
      const ctx = c.getContext('2d')

      await expect(
        Canvg.fromString(ctx, svg, preset).render()
      ).resolves.not.toThrow()
    })

    it('should still render repeated <use> of the same element', async () => {
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">' +
        '<rect id="r" width="5" height="5"/>' +
        '<use href="#r"/><use href="#r" x="5"/></svg>'
      const c = preset.createCanvas(100, 100) as canvas.Canvas
      const ctx = c.getContext('2d')

      await Canvg.fromString(ctx, svg, preset).render()
    })
  })
})
