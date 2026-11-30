import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { openSetup, uploadedImage, setupAppTestEnvironment } from './appTestUtils.js'

setupAppTestEnvironment()

describe('game setup', () => {
  it('previews a selected image and removes it', async () => {
    await openSetup()
    const user = userEvent.setup()
    const input = screen.getByLabelText('Marcus reference photo 1 upload')
    await user.upload(input, uploadedImage())

    const preview = await screen.findByAltText('Marcus reference photo 1 preview')
    expect(preview.getAttribute('src')).toMatch(/^data:image\/png;base64,/)
    expect(screen.getAllByText('PNG, JPEG, or WebP · up to 5 MB').length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Replace' }))
    await user.upload(input, uploadedImage('replacement.webp', 'image/webp', 'replacement'))
    expect((await screen.findByAltText('Marcus reference photo 1 preview')).getAttribute('src')).toBe('data:image/webp;base64,cmVwbGFjZW1lbnQ=')

    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.queryByAltText('Marcus reference photo 1 preview')).toBeNull()
  })

  it('shows inline validation for unsupported types and files over 5 MB', async () => {
    await openSetup()
    const input = screen.getByLabelText('Marcus reference photo 1 upload')
    fireEvent.change(input, { target: { files: [uploadedImage('portrait.gif', 'image/gif')] } })
    expect(await screen.findByText('Choose a PNG, JPEG, or WebP image.')).toBeTruthy()

    fireEvent.change(input, {
      target: { files: [uploadedImage('large.png', 'image/png', new Uint8Array(5 * 1024 * 1024 + 1))] },
    })
    expect(await screen.findByText('Choose an image that is 5 MB or smaller.')).toBeTruthy()
  })

  it('updates the single team name across the roster and logo label', async () => {
    const user = userEvent.setup()
    await openSetup()

    const teamNameInput = screen.getAllByRole('textbox', { name: 'Team name' })[0]
    expect(screen.getAllByRole('textbox', { name: 'Team name' })).toHaveLength(1)
    await user.clear(teamNameInput)
    await user.type(teamNameInput, 'Falcons')

    expect(screen.getAllByText('Falcons').length).toBeGreaterThan(1)
    expect(screen.getAllByText('Falcons').length).toBeGreaterThan(1)
    expect(screen.getByLabelText('Falcons logo upload')).toBeTruthy()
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
    await user.clear(screen.getByRole('textbox', { name: 'Jersey number' }))
    await user.type(screen.getByRole('textbox', { name: 'Jersey number' }), '23')
    await user.upload(
      screen.getByLabelText('Jordan reference photo 1 upload'),
      uploadedImage('jordan.jpg', 'image/jpeg', 'jordan'),
    )
    expect(await screen.findByAltText('Jordan reference photo 1 preview')).toBeTruthy()

    expect(screen.getByRole('button', { name: /#23 Jordan/ }).textContent).toContain('Red Team')
    expect(screen.getByRole('button', { name: /#23 Jordan/ }).getAttribute('aria-pressed')).toBe('true')

    await user.click(screen.getByRole('button', { name: /Save and close/ }))
    expect(container.querySelector('.active-player-copy strong').textContent).toBe('Jordan')
    expect(screen.getByRole('button', { name: /Select Jordan to track stats/ }).textContent).toContain('#23')
  })
})
