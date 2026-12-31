import { DOMParser } from '@xmldom/xmldom'
import * as canvas from 'canvas'
import fetch from 'node-fetch'
import { Canvg, presets, TextElement } from '../src'

const preset = presets.node({
  DOMParser,
  canvas,
  fetch
})

describe('xml:space', () => {
  function parseText(content: string) {
    const c = preset.createCanvas(1, 1) as HTMLCanvasElement
    const svg = `<svg xmlns="http://www.w3.org/2000/svg">${content}</svg>`
    const { document } = Canvg.fromString(c.getContext('2d'), svg, preset)

    return document.documentElement.children[0].children as TextElement[]
  }

  it('keeps leading, repeated and trailing spaces, replacing each tab and newline with a space', () => {
    const [label] = parseText('<text xml:space="preserve">  Item  A\t\nB  </text>')

    expect(label.getText()).toBe('  Item  A  B  ')
  })

  it('inherits preserve and lets a nested tspan restore the default', () => {
    const [
      first,
      second,
      gap
    ] = parseText(
      '<text xml:space="preserve"><tspan>  A  B </tspan><tspan xml:space="default">  C  D </tspan>   </text>'
    )

    expect((first.children[0] as TextElement).getText()).toBe('  A  B ')
    expect((second.children[0] as TextElement).getText()).toBe('C D')
    expect(gap.getText()).toBe('   ')
  })

  it('still collapses spaces when xml:space is omitted', () => {
    const [label] = parseText('<text>  Item   A  </text>')

    expect(label.getText()).toBe('Item A')
  })
})
