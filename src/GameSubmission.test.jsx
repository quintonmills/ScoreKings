import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { setupAppTestEnvironment } from './appTestUtils.js'

setupAppTestEnvironment()

describe('game submission', () => {
  it('finalizes without image assets and displays player takeaways', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /Finalize game/ }))

    expect(await screen.findByRole('dialog', { name: 'Final box score' })).toBeTruthy()
    expect(fetch).toHaveBeenCalledOnce()
    expect(await screen.findByText('Key takeaways for agent outreach')).toBeTruthy()
    expect(screen.getByText('Recorded late-game scoring supports this takeaway.')).toBeTruthy()
    expect(screen.queryByText('API PAYLOAD')).toBeNull()
    expect(screen.queryByText(/"analysisMode"/)).toBeNull()
    expect(screen.queryByRole('img', { name: /QR code/ })).toBeNull()
  })

  it('removes the last play-by-play event when undoing a stat action', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /REBREBOUND/ }))
    await user.click(screen.getByRole('button', { name: /Undo last action/ }))
    await user.click(screen.getByRole('button', { name: /Finalize game/ }))
    await screen.findByRole('dialog', { name: 'Final box score' })

    const payload = JSON.parse(fetch.mock.calls[0][1].body)
    expect(payload.events).toEqual([])
    expect(payload.stats.REB).toBe(0)
  })

  it('records the selected period on game events', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.selectOptions(screen.getByRole('combobox', { name: 'Current game period' }), 'Q3')
    await user.click(screen.getByRole('button', { name: 'Game settings' }))
    expect(screen.queryByLabelText('Quarter / period')).toBeNull()
    await user.click(screen.getByRole('button', { name: /Save and close/ }))
    await user.click(screen.getByRole('button', { name: /REBREBOUND/ }))
    await user.click(screen.getByRole('button', { name: /Finalize game/ }))
    await screen.findByRole('dialog', { name: 'Final box score' })

    const payload = JSON.parse(fetch.mock.calls[0][1].body)
    expect(payload.events[0].period).toBe('Q3')
  })

  it('sends the selected player stats and events without game or outcome fields', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /\+2/ }))
    await user.click(screen.getByRole('button', { name: /Finalize game/ }))
    await screen.findByRole('dialog', { name: 'Final box score' })

    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('https://servercore-pjwe.onrender.com/api/games/finalize')
    expect(options.method).toBe('POST')
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' })

    expect(JSON.parse(options.body)).toEqual({
      playerId: 'p1',
      playerName: 'Marcus',
      stats: { PTS: 2, REB: 0, AST: 0, STL: 0, BLK: 0, TOV: 0 },
      events: [
        {
          period: 'Q1',
          action: 'PTS_2',
          points: 2,
          timestamp: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
          gameClockSeconds: 0,
        },
      ],
      timestamps: {
        startedAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
        completedAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
      },
    })
    expect(JSON.parse(options.body)).not.toHaveProperty('gameId')
    expect(JSON.parse(options.body)).not.toHaveProperty('idempotencyKey')
    expect(JSON.parse(options.body)).not.toHaveProperty('teamName')
    expect(JSON.parse(options.body).events[0]).not.toHaveProperty('playerId')
    expect(JSON.parse(options.body).events[0]).not.toHaveProperty('resultingScore')
    expect(await screen.findByText('Key takeaways for agent outreach')).toBeTruthy()
    expect(screen.getByText('Tracked play context')).toBeTruthy()
    expect(screen.getByText('NIL/scouting angle')).toBeTruthy()
  })

  it('renders fallback copy for null takeaway values', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () =>
        JSON.stringify({
          takeaways: [
            {
              playerId: 'p1',
              playerName: 'Marcus',
              clutchProduction: null,
              trackedPlayContext: 'null',
              leverageAngle: '',
            },
          ],
        }),
    })

    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /Finalize game/ }))

    expect(await screen.findByText('Tracked play context')).toBeTruthy()
    expect(screen.getAllByText('Not enough supported game data for this takeaway.')).toHaveLength(3)
    expect(screen.queryByText('null', { exact: true })).toBeNull()
  })

  it('reports an invalid response when the server omits player takeaways', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () => JSON.stringify({}),
    })
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Finalize game/ }))

    expect(
      await screen.findByText(
        'The server accepted the game but did not return valid takeaways for the selected player.',
      ),
    ).toBeTruthy()
  })
})
