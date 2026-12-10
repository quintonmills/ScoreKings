export const GAME_PERSISTENCE_DEBOUNCE_MS = 300

/**
 * Delay calling `fn` until it has not been invoked for `wait` milliseconds.
 * `flush` runs the pending call immediately; `cancel` drops it.
 * @template {(...args: never[]) => void} T
 * @param {T} fn
 * @param {number} wait
 * @returns {T & { flush: () => void, cancel: () => void }}
 */
export function debounce(fn, wait) {
  let timeoutId = 0
  let pending = false

  const run = () => {
    pending = false
    timeoutId = 0
    fn()
  }

  const debounced = () => {
    pending = true
    window.clearTimeout(timeoutId)
    timeoutId = window.setTimeout(run, wait)
  }

  debounced.flush = () => {
    if (!pending) return
    window.clearTimeout(timeoutId)
    run()
  }

  debounced.cancel = () => {
    pending = false
    window.clearTimeout(timeoutId)
    timeoutId = 0
  }

  return debounced
}
