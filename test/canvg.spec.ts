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
const expectPixel = (actual: ArrayLike<number>, expected: number[]) => {
  expected.forEach((channel, index) => {
    expect(Math.abs(actual[index] - channel)).toBeLessThanOrEqual(2)
  })
}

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

    it('should render linearGradient with spreadMethod="reflect"', async () => {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="4"><defs><linearGradient id="g" x1="0" y1="0" x2="4" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="reflect"><stop offset="0" stop-color="#ff0000"/><stop offset="1" stop-color="#0000ff"/></linearGradient></defs><rect width="12" height="4" fill="url(#g)"/></svg>'
      const c = preset.createCanvas(12, 4) as canvas.Canvas
      const ctx = c.getContext('2d')
      const canvg = Canvg.fromString(ctx, svg, preset)

      await canvg.render()

      expectPixel(ctx.getImageData(2, 2, 1, 1).data, [
        96,
        0,
        159,
        255
      ])
      expectPixel(ctx.getImageData(6, 2, 1, 1).data, [
        159,
        0,
        96,
        255
      ])
      expectPixel(ctx.getImageData(10, 2, 1, 1).data, [
        96,
        0,
        159,
        255
      ])
    })

    it('should render linearGradient with spreadMethod="repeat"', async () => {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="4"><defs><linearGradient id="g" x1="0" y1="0" x2="4" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="repeat"><stop offset="0" stop-color="#ff0000"/><stop offset="1" stop-color="#0000ff"/></linearGradient></defs><rect width="12" height="4" fill="url(#g)"/></svg>'
      const c = preset.createCanvas(12, 4) as canvas.Canvas
      const ctx = c.getContext('2d')
      const canvg = Canvg.fromString(ctx, svg, preset)

      await canvg.render()

      expectPixel(ctx.getImageData(2, 2, 1, 1).data, [
        96,
        0,
        159,
        255
      ])
      expectPixel(ctx.getImageData(6, 2, 1, 1).data, [
        96,
        0,
        159,
        255
      ])
      expectPixel(ctx.getImageData(10, 2, 1, 1).data, [
        96,
        0,
        159,
        255
      ])
    })

    it('should inherit spreadMethod="reflect" via href', async () => {
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="4"><defs><linearGradient id="base" x1="0" y1="0" x2="4" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="reflect"><stop offset="0" stop-color="#ff0000"/><stop offset="1" stop-color="#0000ff"/></linearGradient><linearGradient id="derived" href="#base"/></defs><rect width="12" height="4" fill="url(#derived)"/></svg>'
      const c = preset.createCanvas(12, 4) as canvas.Canvas
      const ctx = c.getContext('2d')
      const canvg = Canvg.fromString(ctx, svg, preset)

      await canvg.render()

      expectPixel(ctx.getImageData(6, 2, 1, 1).data, [
        159,
        0,
        96,
        255
      ])
    })
  })
})
