import { afterEach, beforeEach, vi } from 'vitest'
import { createElement } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'

export const uploadedImage = (name = 'photo.png', type = 'image/png', contents = 'image-bytes') =>
  new File([contents], name, { type })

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

export function setupAppTestEnvironment() {
  beforeEach(() => {
    storedValues.clear()
    Object.defineProperty(window, 'localStorage', { configurable: true, value: localStorageMock })
    vi.stubGlobal('fetch', vi.fn(async (_url, options) => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () => JSON.stringify({
        takeaways: JSON.parse(options.body).players.map((player) => ({
          playerId: player.id,
          playerName: player.name,
          clutchProduction: 'Recorded late-game scoring supports this takeaway.',
          efficiencyAndDecisionMaking: 'The tracked game events support this takeaway.',
          leverageAngle: 'Supports a focused NIL discussion.',
        })),
      }),
    })))
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
}
