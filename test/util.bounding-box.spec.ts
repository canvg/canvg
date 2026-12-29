import { BoundingBox } from '../src/BoundingBox'

describe('BoundingBox', () => {
  it('keeps the horizontal offset of a cubic curve with a vertical extremum', () => {
    const bounds = new BoundingBox()

    bounds.addBezierCurve(30, -150, 30, -30, 90, -30, 90, -150)

    expect(bounds.x1).toBe(30)
    expect(bounds.x2).toBe(90)
    expect(bounds.y1).toBe(-150)
    expect(bounds.y2).toBe(-60)
  })

  it('keeps the vertical offset of a cubic curve with a horizontal extremum', () => {
    const bounds = new BoundingBox()

    bounds.addBezierCurve(-150, 30, -30, 30, -30, 90, -150, 90)

    expect(bounds.y1).toBe(30)
    expect(bounds.y2).toBe(90)
    expect(bounds.x1).toBe(-150)
    expect(bounds.x2).toBe(-60)
  })

  it('keeps the peak when the cubic coefficient is close to zero', () => {
    const bounds = new BoundingBox()

    bounds.addBezierCurve(1, 0.1, 2, 0.5, 3, 0.5, 4, 0.1)

    expect(bounds.y2).toBeCloseTo(0.4, 10)
    expect(bounds.y1).toBe(0.1)
  })

  it('finds the peak of a quadratic curve', () => {
    const bounds = new BoundingBox()

    bounds.addQuadraticCurve(30, 45, 60, 105, 90, 45)

    expect(bounds.y2).toBeCloseTo(75)
    expect(bounds.y1).toBe(45)
    expect(bounds.x1).toBe(30)
    expect(bounds.x2).toBe(90)
  })

  it('finds a quadratic extremum away from the midpoint', () => {
    const bounds = new BoundingBox()

    bounds.addQuadraticCurve(3, 1, 6, 3, 8, 2)

    expect(bounds.y2).toBeCloseTo(7 / 3, 10)
    expect(bounds.y1).toBe(1)
  })

  it('uses only the endpoints of a straight quadratic segment', () => {
    const bounds = new BoundingBox()

    bounds.addQuadraticCurve(30, 20, 30, 40, 30, 60)

    expect(bounds.x1).toBe(30)
    expect(bounds.x2).toBe(30)
    expect(bounds.y1).toBe(20)
    expect(bounds.y2).toBe(60)
  })
})
