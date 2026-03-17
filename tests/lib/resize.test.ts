import { describe, it, expect } from 'vitest'
import { calculateResizeDimensions } from '@/lib/resize'

describe('calculateResizeDimensions', () => {
  it('scales down image wider than max width', () => {
    const result = calculateResizeDimensions(2400, 1800, 1200)
    expect(result).toEqual({ width: 1200, height: 900 })
  })

  it('does not upscale smaller images', () => {
    const result = calculateResizeDimensions(800, 600, 1200)
    expect(result).toEqual({ width: 800, height: 600 })
  })

  it('handles portrait orientation', () => {
    const result = calculateResizeDimensions(1800, 2400, 1200)
    expect(result).toEqual({ width: 1200, height: 1600 })
  })
})
