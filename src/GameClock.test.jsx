import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import App from './App.jsx'
import { GAME_PERSISTENCE_DEBOUNCE_MS } from './debounce.js'
import { localStorageMock, setupAppTestEnvironment, waitForSavedGame } from './appTestUtils.js'

setupAppTestEnvironment()

describe('game clock', () => {
  it('starts and pauses the count-up game clock', async () => {
    vi.useFakeTimers()
    const { container } = render(<App />)

    const scoreboard = container.querySelector('.scoreboard')
    expect(scoreboard.textContent).not.toContain('TRACKING ONE ATHLETE')
    expect(scoreboard.textContent).not.toContain('ATHLETE POINTS')
    expect(scoreboard.textContent).not.toContain('Marcus')
    expect(screen.getByText('00:00')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Start game clock' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(screen.getByText('00:03')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Pause game clock' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(screen.getByText('00:03')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start game clock' }).textContent).toBe('Resume')
  })

  it('checkpoints the clock without rewriting the full game state every second', async () => {
    vi.useFakeTimers()
    const setItem = vi.spyOn(localStorageMock, 'setItem')
    render(<App />)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(GAME_PERSISTENCE_DEBOUNCE_MS)
    })
    setItem.mockClear()

    fireEvent.click(screen.getByRole('button', { name: 'Start game clock' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })

    expect(setItem.mock.calls.filter(([key]) => key === 'scorekings-game-state-v1')).toHaveLength(0)
    expect(JSON.parse(window.localStorage.getItem('scorekings-game-clock-v1'))).toMatchObject({
      version: 1,
      clockSeconds: 5,
    })

    fireEvent.click(screen.getByRole('button', { name: /REBREBOUND/ }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(GAME_PERSISTENCE_DEBOUNCE_MS)
    })
    expect(JSON.parse(window.localStorage.getItem('scorekings-game-state-v1')).clockSeconds).toBe(5)

    fireEvent.click(screen.getByRole('button', { name: 'Pause game clock' }))
    expect(JSON.parse(window.localStorage.getItem('scorekings-game-clock-v1')).clockSeconds).toBe(5)
  })

  it('applies an optional countdown and can return to count-up mode', async () => {
    vi.useFakeTimers()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Game settings' }))

    fireEvent.click(screen.getByRole('switch', { name: 'Enable custom countdown' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Custom countdown duration (MM:SS)' }), {
      target: { value: '00:02' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply clock settings' }))
    expect(screen.getByText('00:02')).toBeTruthy()
    expect(screen.getByRole('switch', { name: 'Enable custom countdown' }).checked).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /Save and close/ }))

    fireEvent.click(screen.getByRole('button', { name: 'Start game clock' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(screen.getByText('00:01')).toBeTruthy()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(screen.getByText('00:00')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start game clock' }).textContent).toBe('Start')

    fireEvent.click(screen.getByRole('button', { name: 'Game settings' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Enable custom countdown' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply clock settings' }))
    fireEvent.click(screen.getByRole('button', { name: /Save and close/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Start game clock' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(screen.getByText('00:01')).toBeTruthy()
  })

  it('rejects invalid custom countdown durations without changing the clock', async () => {
    render(<App />)
    await waitForSavedGame()
    fireEvent.click(screen.getByRole('button', { name: 'Game settings' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Enable custom countdown' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Custom countdown duration (MM:SS)' }), {
      target: { value: '00:00' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply clock settings' }))

    expect(screen.getByRole('alert').textContent).toContain('Enter a duration')
    expect(screen.getByText('00:00')).toBeTruthy()
    expect(
      JSON.parse(window.localStorage.getItem('scorekings-game-state-v1')).customClockEnabled,
    ).toBe(false)
  })

  it('persists custom countdown settings across a page reload', async () => {
    const firstRender = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Game settings' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Enable custom countdown' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Custom countdown duration (MM:SS)' }), {
      target: { value: '01:15' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply clock settings' }))
    await expect(waitForSavedGame()).resolves.toMatchObject({
      version: 3,
      customClockEnabled: true,
      customClockDurationSeconds: 75,
      clockSeconds: 75,
    })

    firstRender.unmount()
    render(<App />)
    expect(screen.getByText('01:15')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Game settings' }))
    expect(screen.getByRole('switch', { name: 'Enable custom countdown' }).checked).toBe(true)
    expect(screen.getByRole('textbox', { name: 'Custom countdown duration (MM:SS)' }).value).toBe(
      '01:15',
    )
  })
})
