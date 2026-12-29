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
  describe('rotate', () => {
    it.each([
      '90 16 16',
      '90deg 16 16',
      '1.5707963267948966rad, 16, 16',
      '100grad 16 16',
      '0.25turn 16 16',
      '1.5707963267948966RaD 16 16',
      '100GRAD 16 16',
      '0.25Turn 16 16'
    ])('renders a quarter turn about the pivot with rotate(%s)', async (rotation) => {
      const c = preset.createCanvas(32, 32) as HTMLCanvasElement
      const ctx = c.getContext('2d')
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32">
        <rect x="17" y="5" width="4" height="6" transform="rotate(${rotation})"/>
      </svg>`

      await Canvg.fromString(ctx, svg, preset).render()

      expect(ctx.getImageData(26, 17, 1, 1).data[3]).toBe(255)
      expect(ctx.getImageData(18, 7, 1, 1).data[3]).toBe(0)
    })
  })

  describe('render', () => {
    it('should render twice without deadlock', async () => {
      const svg = await fs.readFile(path.join(__dirname, 'svgs/favicon.svg'), 'utf8')
      const c = preset.createCanvas(1280, 720) as canvas.Canvas
      const ctx = c.getContext('2d')
      const canvg = Canvg.fromString(ctx, svg, preset)

      await canvg.render()
      await canvg.render()
    }, 200)
  })
})
