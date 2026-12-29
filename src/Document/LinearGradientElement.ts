import { RenderingContext2D } from '../types'
import { BoundingBox } from '../BoundingBox'
import { Property } from '../Property'
import { Document } from './Document'
import { PathElement } from './PathElement'
import { GradientElement } from './GradientElement'
import { StopElement } from './StopElement'

export class LinearGradientElement extends GradientElement {
  override type = 'linearGradient'

  constructor(
    document: Document,
    node: HTMLElement,
    captureTextNodes?: boolean
  ) {
    super(document, node, captureTextNodes)

    this.attributesToInherit.push(
      'x1',
      'y1',
      'x2',
      'y2'
    )
  }

  getGradient(ctx: RenderingContext2D, element: PathElement) {
    const coords = this.getCoordinates(ctx, element)

    if (!coords) {
      return null
    }

    const {
      x1,
      y1,
      x2,
      y2
    } = coords

    if (x1 === x2 && y1 === y2) {
      return null
    }

    return ctx.createLinearGradient(x1, y1, x2, y2)
  }

  protected getCoordinates(ctx: RenderingContext2D, element: PathElement) {
    const isBoundingBoxUnits = this.getGradientUnits() === 'objectBoundingBox'
    const boundingBox: BoundingBox | null = isBoundingBoxUnits
      ? element.getBoundingBox(ctx)
      : null

    if (isBoundingBoxUnits && !boundingBox) {
      return null
    }

    if (!this.getAttribute('x1').hasValue()
      && !this.getAttribute('y1').hasValue()
      && !this.getAttribute('x2').hasValue()
      && !this.getAttribute('y2').hasValue()
    ) {
      this.getAttribute('x1', true).setValue(0)
      this.getAttribute('y1', true).setValue(0)
      this.getAttribute('x2', true).setValue(1)
      this.getAttribute('y2', true).setValue(0)
    }

    const x1 = isBoundingBoxUnits
      ? boundingBox.x + boundingBox.width * this.getAttribute('x1').getNumber()
      : this.getAttribute('x1').getPixels('x')
    const y1 = isBoundingBoxUnits
      ? boundingBox.y + boundingBox.height * this.getAttribute('y1').getNumber()
      : this.getAttribute('y1').getPixels('y')
    const x2 = isBoundingBoxUnits
      ? boundingBox.x + boundingBox.width * this.getAttribute('x2').getNumber()
      : this.getAttribute('x2').getPixels('x')
    const y2 = isBoundingBoxUnits
      ? boundingBox.y + boundingBox.height * this.getAttribute('y2').getNumber()
      : this.getAttribute('y2').getPixels('y')

    return {
      x1,
      y1,
      x2,
      y2,
      boundingBox
    }
  }

  protected override buildGradient(
    ctx: RenderingContext2D,
    element: PathElement,
    stops: StopElement[],
    parentOpacityProp: Property
  ): CanvasGradient | null {
    const spreadMethod = this.getSpreadMethod()

    if (spreadMethod !== 'reflect' && spreadMethod !== 'repeat') {
      return super.buildGradient(ctx, element, stops, parentOpacityProp)
    }

    const coords = this.getCoordinates(ctx, element)

    if (!coords) {
      return null
    }

    const {
      x1,
      y1,
      x2,
      y2
    } = coords

    if (x1 === x2 && y1 === y2) {
      return null
    }

    const targetBoundingBox = coords.boundingBox ?? element.getBoundingBox(ctx)
    let bounds: BoundingBox | { x: number, y: number, width: number, height: number }

    if (targetBoundingBox) {
      bounds = targetBoundingBox
    } else {
      const rootView = this.document.screen.viewPort.getRoot()

      bounds = {
        x: 0,
        y: 0,
        width: rootView.width,
        height: rootView.height
      }
    }

    if (bounds.width === 0 && bounds.height === 0) {
      return super.buildGradient(ctx, element, stops, parentOpacityProp)
    }

    const dx = x2 - x1
    const dy = y2 - y1
    const lenSq = dx * dx + dy * dy
    const corners = [
      [bounds.x, bounds.y],
      [bounds.x + bounds.width, bounds.y],
      [bounds.x, bounds.y + bounds.height],
      [bounds.x + bounds.width, bounds.y + bounds.height]
    ]
    const projections = corners.map(([cx, cy]) => ((cx - x1) * dx + (cy - y1) * dy) / lenSq)
    const tMin = Math.min(...projections)
    const tMax = Math.max(...projections)

    if (!Number.isFinite(tMin) || !Number.isFinite(tMax)) {
      return super.buildGradient(ctx, element, stops, parentOpacityProp)
    }

    let kMin = Math.min(0, Math.floor(tMin))
    let kMax = Math.max(1, Math.ceil(tMax))
    const MAX_SPREAD_CYCLES = 1024

    if (kMax - kMin > MAX_SPREAD_CYCLES) {
      let clampedMin = Math.max(kMin, -Math.floor(MAX_SPREAD_CYCLES / 2))
      const clampedMax = Math.min(kMax, clampedMin + MAX_SPREAD_CYCLES)

      clampedMin = Math.max(kMin, clampedMax - MAX_SPREAD_CYCLES)
      kMin = clampedMin
      kMax = clampedMax
    }

    const span = kMax - kMin

    if (span <= 1 && kMin === 0) {
      return super.buildGradient(ctx, element, stops, parentOpacityProp)
    }

    const gradient = ctx.createLinearGradient(
      x1 + kMin * dx,
      y1 + kMin * dy,
      x1 + kMax * dx,
      y1 + kMax * dy
    )
    const resolvedStops = stops.map(stop => ({
      offset: stop.offset,
      color: this.addParentOpacity(parentOpacityProp, stop.color)
    }))
    const clampOffset = (value: number) => Math.min(1, Math.max(0, value))

    if (resolvedStops.length === 0) {
      return gradient
    }

    for (let k = kMin; k < kMax; k += 1) {
      const cycleIndex = k - kMin
      const isReversed = spreadMethod === 'reflect' && (((k % 2) + 2) % 2) === 1

      if (isReversed) {
        for (let i = resolvedStops.length - 1; i >= 0; i -= 1) {
          const stop = resolvedStops[i]

          gradient.addColorStop(clampOffset((cycleIndex + (1 - stop.offset)) / span), stop.color)
        }
      } else {
        if (spreadMethod === 'repeat' && resolvedStops[0].offset > 0) {
          gradient.addColorStop(clampOffset(cycleIndex / span), resolvedStops[0].color)
        }

        for (const stop of resolvedStops) {
          gradient.addColorStop(clampOffset((cycleIndex + stop.offset) / span), stop.color)
        }

        if (spreadMethod === 'repeat' && resolvedStops[resolvedStops.length - 1].offset < 1) {
          gradient.addColorStop(clampOffset((cycleIndex + 1) / span), resolvedStops[resolvedStops.length - 1].color)
        }
      }
    }

    return gradient
  }
}
