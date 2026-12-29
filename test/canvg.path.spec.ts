import { DOMParser } from '@xmldom/xmldom'
import * as canvas from 'canvas'
import fetch from 'node-fetch'
import {
  Canvg,
  PathElement,
  presets
} from '../src'

const preset = presets.node({
  DOMParser,
  canvas,
  fetch
})

function getPathBounds(d: string) {
  const c = preset.createCanvas(1, 1) as HTMLCanvasElement
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`
  const canvg = Canvg.fromString(c.getContext('2d'), svg, preset)
  const path = canvg.document.documentElement.children[0] as PathElement

  return path.path()
}

describe('PathElement', () => {
  it('includes both halves of an ellipse in the bounding box', () => {
    expect(
      getPathBounds('M0 -71 a80 71 0 0 1 0 142 a80 71 0 0 1 0 -142')
    ).toMatchObject({
      x1: -80,
      y1: -71,
      x2: 80,
      y2: 71
    })
  })

  it('includes only the extrema on the selected arc', () => {
    expect(
      getPathBounds('M20 10 A10 20 0 0 0 20 50')
    ).toMatchObject({
      x1: 10,
      y1: 10,
      x2: 20,
      y2: 50
    })
  })

  it('follows the large arc across the zero angle', () => {
    expect(
      getPathBounds('M15 10 A5 5 0 1 1 10 15')
    ).toMatchObject({
      x1: 10,
      y1: 10,
      x2: 20,
      y2: 20
    })
  })

  it('accounts for rotation of the ellipse axes', () => {
    const bounds = getPathBounds(`M30 30 A${Math.sqrt(200)} ${Math.sqrt(50)} 45 0 1 10 10`)

    expect(bounds.x1).toBeCloseTo(20 - Math.sqrt(125))
    expect(bounds.y1).toBeCloseTo(10)
    expect(bounds.x2).toBeCloseTo(30)
    expect(bounds.y2).toBeCloseTo(20 + Math.sqrt(125))
  })
})
