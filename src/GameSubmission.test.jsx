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
    expect(payload.players[0].reb).toBe(0)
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

  it('sends all game data without image fields and displays returned takeaways', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /\+2/ }))
    await user.click(screen.getByRole('button', { name: /Finalize game/ }))
    await screen.findByRole('dialog', { name: 'Final box score' })

    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('https://servercore-pjwe.onrender.com/api/games/finalize')
    expect(options.method).toBe('POST')
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' })

    const expectedPlayers = [
      {
        id: 'p1',
        team: 'Team A',
        jersey: '3',
        name: 'Marcus',
        pts: 2,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        to: 0,
      },
    ]

    expect(JSON.parse(options.body)).toEqual({
      gameId: expect.stringMatching(/^game-\d{4}-\d\d-\d\dT/),
      idempotencyKey: expect.stringMatching(/^game-\d{4}-\d\d-\d\dT/),
      analysisMode: 'nil_agent_outreach',
      status: 'COMPLETED',
      startedAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
      completedAt: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
      location: 'Marietta Rec League',
      events: [{
        period: 'Q1',
        playerId: 'p1',
        action: 'PTS_2',
        timestamp: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
        gameClockSeconds: 0,
        resultingScore: { teamA: 2, teamB: 0 },
      }],
      boxScore: expectedPlayers.map((player) => ({
        playerId: player.id,
        name: player.name,
        jersey: player.jersey,
        PTS: player.pts,
        REB: player.reb,
        AST: player.ast,
        STL: player.stl,
        BLK: player.blk,
        TOV: player.to,
      })),
      teamName: 'Red Team',
      players: expectedPlayers,
    })
    expect(JSON.parse(options.body)).not.toHaveProperty('teamLogo')
    expect(JSON.parse(options.body).players.every((player) => !('photos' in player))).toBe(true)
    expect(await screen.findByText('Key takeaways for agent outreach')).toBeTruthy()
    expect(screen.getByText('Tracked play context')).toBeTruthy()
    expect(screen.getByText('NIL/scouting angle')).toBeTruthy()
  })

  it('renders fallback copy for null takeaway values', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () => JSON.stringify({
        takeaways: [{
          playerId: 'p1',
          playerName: 'Marcus',
          clutchProduction: null,
          trackedPlayContext: 'null',
          leverageAngle: '',
        }],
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

    expect(await screen.findByText(
      'The server accepted the game but did not return valid takeaways for every player.',
    )).toBeTruthy()
  })
})
