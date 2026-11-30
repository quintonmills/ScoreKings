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
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () => JSON.stringify({
        graphics: [
          {
            playerId: 'p1',
            playerName: 'Marcus',
            publicUrl: 'https://cdn.scorekings.example/marcus-flyer.png',
            downloadUrl: 'https://api.scorekings.example/games/game-101/flyer/marcus/download',
          },
          {
            playerId: 'p2',
            playerName: 'Jordan',
            publicUrl: 'https://cdn.scorekings.example/jordan-flyer.png',
          },
        ],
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
