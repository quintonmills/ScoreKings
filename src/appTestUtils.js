import { afterEach, beforeEach, vi } from 'vitest'
import { createElement } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { GAME_STORAGE_KEY } from './gameState.js'

const storedValues = new Map()
export const localStorageMock = {
  getItem: (key) => storedValues.get(key) ?? null,
  setItem: (key, value) => storedValues.set(key, String(value)),
  removeItem: (key) => storedValues.delete(key),
  clear: () => storedValues.clear(),
}

export function openSetup() {
  render(createElement(App))
  return userEvent.setup().click(screen.getByRole('button', { name: 'Game settings' }))
}

export function waitForSavedGame() {
  return waitFor(() => {
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY)
    if (!raw) throw new Error('Game state has not been saved yet.')
    return JSON.parse(raw)
  })
}

export function setupAppTestEnvironment() {
  beforeEach(() => {
    storedValues.clear()
    Object.defineProperty(window, 'localStorage', { configurable: true, value: localStorageMock })
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url, options) => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        text: async () =>
          JSON.stringify({
            takeaways: [
              {
                playerId: JSON.parse(options.body).playerId,
                playerName: JSON.parse(options.body).playerName,
                clutchProduction: 'Recorded late-game scoring supports this takeaway.',
                trackedPlayContext: 'The tracked game events support this takeaway.',
                leverageAngle: 'Supports a focused NIL discussion.',
              },
            ],
          }),
      })),
    )
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
}
