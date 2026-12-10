import { afterEach, describe, expect, it, vi } from 'vitest'
import { debounce } from './debounce.js'

afterEach(() => {
  vi.useRealTimers()
})

describe('debounce', () => {
  it('runs once after the wait, flush, or cancel', () => {
    vi.useFakeTimers()
    const fn = vi.fn()
    const debounced = debounce(fn, 300)

    debounced()
    debounced()
    expect(fn).not.toHaveBeenCalled()

    vi.advanceTimersByTime(300)
    expect(fn).toHaveBeenCalledOnce()

    debounced()
    debounced.flush()
    expect(fn).toHaveBeenCalledTimes(2)

    debounced()
    debounced.cancel()
    vi.advanceTimersByTime(300)
    expect(fn).toHaveBeenCalledTimes(2)
  })
})
