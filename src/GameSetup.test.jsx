import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { openSetup, setupAppTestEnvironment } from './appTestUtils.js'

setupAppTestEnvironment()

describe('game setup', () => {
  it('does not show player-photo or team-logo upload controls', async () => {
    await openSetup()
    expect(screen.queryByText(/reference photo/i)).toBeNull()
    expect(screen.queryByLabelText(/logo upload/i)).toBeNull()
    expect(screen.queryAllByLabelText(/upload/i)).toHaveLength(0)
  })

  it('updates the team name across the roster without image controls', async () => {
    const user = userEvent.setup()
    await openSetup()

    const teamNameInput = screen.getAllByRole('textbox', { name: 'Team name' })[0]
    expect(screen.getAllByRole('textbox', { name: 'Team name' })).toHaveLength(1)
    await user.clear(teamNameInput)
    await user.type(teamNameInput, 'Falcons')

    expect(screen.getAllByText('Falcons').length).toBeGreaterThan(1)
    expect(screen.getAllByText('Falcons').length).toBeGreaterThan(1)
    expect(screen.queryByLabelText('Falcons logo upload')).toBeNull()
    expect(screen.getAllByRole('textbox', { name: 'Team name' })).toHaveLength(1)
    expect(screen.queryByRole('combobox', { name: 'Team' })).toBeNull()
    expect(screen.queryByText('Blue Team')).toBeNull()
  })

  it('edits player details in setup and reflects the name and jersey on the dashboard', async () => {
    const user = userEvent.setup()
    const { container } = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Game settings' }))

    await user.clear(screen.getByRole('textbox', { name: 'Player name' }))
    await user.type(screen.getByRole('textbox', { name: 'Player name' }), 'Jordan')
    expect(container.querySelector('.active-player-copy strong').textContent).toBe('Marcus')
    await user.clear(screen.getByRole('textbox', { name: 'Jersey number' }))
    await user.type(screen.getByRole('textbox', { name: 'Jersey number' }), '23')
    expect(screen.getByRole('button', { name: /#23 Jordan/ }).textContent).toContain('Red Team')
    expect(screen.getByRole('button', { name: /#23 Jordan/ }).getAttribute('aria-pressed')).toBe(
      'true',
    )

    await user.click(screen.getByRole('button', { name: /Save and close/ }))
    expect(container.querySelector('.active-player-copy strong').textContent).toBe('Jordan')
    expect(
      screen.getByRole('button', { name: /Select Jordan to track stats/ }).textContent,
    ).toContain('#23')
  })
})
