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
    it('should clip a raster image using slice to its own viewport', async () => {
      const source = canvas.createCanvas(40, 20)
      const sourceContext = source.getContext('2d')
      sourceContext.fillStyle = 'red'
      sourceContext.fillRect(0, 0, 40, 20)
      const image = source.toDataURL()
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80">
        <image x="20" y="20" width="40" height="40"
          preserveAspectRatio="xMidYMid slice" href="${image}"/>
        <image x="0" y="0" width="10" height="5" href="${image}"/>
      </svg>`
      const target = canvas.createCanvas(80, 80)
      const ctx = target.getContext('2d')

      await Canvg.fromString(ctx, svg, preset).render()

      expect(Array.from(ctx.getImageData(40, 40, 1, 1).data)).toEqual([255, 0, 0, 255])
      expect(ctx.getImageData(10, 40, 1, 1).data[3]).toBe(0)
      expect(ctx.getImageData(70, 40, 1, 1).data[3]).toBe(0)
      expect(ctx.getImageData(5, 2, 1, 1).data[3]).toBe(255)
    })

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
