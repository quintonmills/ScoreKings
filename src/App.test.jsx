import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { setupAppTestEnvironment } from './appTestUtils.js'

setupAppTestEnvironment()

describe('game board', () => {
  it('uses the top clock strip without branding header or footer banners', () => {
    const { container } = render(<App />)
    const scoreboard = container.querySelector('.scoreboard')
    const mainContent = container.querySelector('.main-content')

    expect(container.querySelector('header')).toBeNull()
    expect(container.querySelector('footer')).toBeNull()
    expect(
      scoreboard.compareDocumentPosition(mainContent) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Game settings' })).toBeTruthy()
  })

  it('starts with Marcus only and records his stats', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    expect(container.querySelector('.active-player-copy strong').textContent).toBe('Marcus')
    expect(screen.getAllByRole('button', { name: /Select .* to track stats/ })).toHaveLength(1)
    expect(screen.getByRole('region', { name: 'Red Team roster' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Blue Team roster' })).toBeNull()
    expect(container.querySelector('.active-indicator')).toBeNull()
    expect(container.querySelectorAll('.active-stat')).toHaveLength(6)
    expect(screen.getByRole('button', { name: /\+2/ }).hasAttribute('disabled')).toBe(false)

    await user.click(screen.getByRole('button', { name: /\+2/ }))
    expect(container.querySelector('.active-player-copy strong').textContent).toBe('Marcus')
    expect(container.querySelector('.active-stats').textContent).toContain('2PTS')
    await user.click(screen.getByRole('button', { name: /REBREBOUND/ }))
    expect(
      [...container.querySelectorAll('.active-stat strong')].map((stat) => stat.textContent),
    ).toEqual(['2', '1', '0', '0', '0', '0'])
  })
})

describe('game state persistence', () => {
  it('keeps the initialized one-player roster after reload', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)

    await user.click(screen.getByRole('button', { name: 'Game settings' }))

    expect(screen.getByRole('button', { name: 'Remove Marcus' }).hasAttribute('disabled')).toBe(
      true,
    )
    await user.click(screen.getByRole('button', { name: /Save and close/ }))

    const savedState = JSON.parse(window.localStorage.getItem('scorekings-game-state-v1'))
    expect(savedState.players.map((player) => player.id)).toEqual(['p1'])
    expect(savedState.activePlayerId).toBe('p1')
    expect(savedState.events).toEqual([])
    expect(savedState.history).toEqual([])

    firstRender.unmount()
    render(<App />)
    expect(screen.getAllByRole('button', { name: /Select .* to track stats/ })).toHaveLength(1)
  })

  it('restores game details, active player, stats, and events after remount', async () => {
    const user = userEvent.setup()
    const firstRender = render(<App />)
    await user.click(screen.getByRole('button', { name: /\+2/ }))
    await user.click(screen.getByRole('button', { name: /\+3/ }))
    await user.click(screen.getByRole('button', { name: 'Game settings' }))
    const teamAName = screen.getAllByRole('textbox', { name: 'Team name' })[0]
    await user.clear(teamAName)
    await user.type(teamAName, 'Falcons')
    await user.click(screen.getByRole('button', { name: /Save and close/ }))

    const savedState = JSON.parse(window.localStorage.getItem('scorekings-game-state-v1'))
    expect(savedState.players).toHaveLength(1)
    expect(savedState.activePlayerId).toBe('p1')
    expect(savedState.events).toHaveLength(2)
    firstRender.unmount()

    const { container } = render(<App />)
    expect(container.querySelector('.active-player-copy > span:last-child').textContent).toBe(
      'Falcons',
    )
    expect(container.querySelector('.active-player-copy strong').textContent).toBe('Marcus')
    expect(container.querySelector('.active-stats').textContent).toContain('5PTS')
    expect(
      screen.getByRole('button', { name: 'Select Marcus to track stats' }).textContent,
    ).toContain('5')
    expect(screen.getAllByRole('button', { name: /Select .* to track stats/ })).toHaveLength(1)
  })

  it('clears saved data and resets the board only when Reset Board is clicked', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(screen.getByRole('button', { name: /\+2/ }))
    expect(window.localStorage.getItem('scorekings-game-state-v1')).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Reset Board' }))

    expect(window.localStorage.getItem('scorekings-game-state-v1')).toBeNull()
    expect(container.querySelector('.active-player-copy > span:last-child').textContent).toBe(
      'Red Team',
    )
    expect(container.querySelector('.active-player-copy strong').textContent).toBe('Marcus')
  })
})
