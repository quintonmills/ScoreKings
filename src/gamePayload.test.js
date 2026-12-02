import { describe, expect, it } from 'vitest'
import { createFinalizePayload, isFinalizePayloadWithinLimit, MAX_GAME_PAYLOAD_BYTES } from './gamePayload.js'

describe('createFinalizePayload', () => {
  it('sends one team name and its logo under the backend field names', () => {
    const payload = createFinalizePayload({
      game: { location: 'Gym', teamA: 'Home', teamB: 'Away' },
      players: [{
        id: 'p1',
        team: 'Team A',
        jersey: '3',
        name: 'Marcus',
        pts: 2,
        reb: 1,
        ast: 0,
        stl: 0,
        blk: 0,
        to: 0,
      }],
      events: [{
        period: 'Q1',
        playerId: 'p1',
        action: 'PTS_2',
        timestamp: '2026-01-02T03:04:05.000Z',
        resultingScore: { teamA: 2, teamB: 0 },
      }],
      startedAt: '2026-01-02T03:00:00.000Z',
      completedAt: '2026-01-02T04:00:00.000Z',
    })

    expect(payload).toEqual({
      gameId: 'game-2026-01-02T03:00:00.000Z',
      idempotencyKey: 'game-2026-01-02T03:00:00.000Z',
      analysisMode: 'nil_agent_outreach',
      status: 'COMPLETED',
      startedAt: '2026-01-02T03:00:00.000Z',
      completedAt: '2026-01-02T04:00:00.000Z',
      location: 'Gym',
      teamName: 'Home',
      events: [{
        period: 'Q1',
        playerId: 'p1',
        action: 'PTS_2',
        timestamp: '2026-01-02T03:04:05.000Z',
        resultingScore: { teamA: 2, teamB: 0 },
      }],
      boxScore: [{
        playerId: 'p1',
        name: 'Marcus',
        jersey: '3',
        PTS: 2,
        REB: 1,
        AST: 0,
        STL: 0,
        BLK: 0,
        TOV: 0,
      }],
      players: [{
        id: 'p1',
        team: 'Team A',
        jersey: '3',
        name: 'Marcus',
        pts: 2,
        reb: 1,
        ast: 0,
        stl: 0,
        blk: 0,
        to: 0,
      }],
    })
  })

  it('submits all tracked players without image fields', () => {
    const payload = createFinalizePayload({
      game: { location: 'Gym', teamA: 'Home', teamB: 'Away' },
      players: [
        { id: 'top', team: 'Team B', jersey: '1', name: 'Top', pts: 10, reb: 0, ast: 0, stl: 0, blk: 0, to: 0 },
        { id: 'next', team: 'Team A', jersey: '2', name: 'Next', pts: 8, reb: 0, ast: 0, stl: 0, blk: 0, to: 0 },
      ],
      events: [],
      startedAt: '2026-01-02T03:00:00.000Z',
      completedAt: '2026-01-02T04:00:00.000Z',
    })

    expect(payload.players).toHaveLength(2)
    expect(payload.players[0].id).toBe('top')
    expect(payload.players[0].team).toBe('Team A')
    expect(payload.players[1].id).toBe('next')
    expect(payload.players[1].team).toBe('Team A')
    expect(payload.players.every((player) => !('photos' in player))).toBe(true)
    expect(payload).not.toHaveProperty('teamLogo')
    expect(payload.boxScore).toEqual([
      { playerId: 'top', name: 'Top', jersey: '1', PTS: 10, REB: 0, AST: 0, STL: 0, BLK: 0, TOV: 0 },
      { playerId: 'next', name: 'Next', jersey: '2', PTS: 8, REB: 0, AST: 0, STL: 0, BLK: 0, TOV: 0 },
    ])
    expect(payload).toMatchObject({ teamName: 'Home' })
    expect(payload).not.toHaveProperty('teamA')
    expect(payload).not.toHaveProperty('teamB')
    expect(payload).not.toHaveProperty('teams')
  })

  describe('isFinalizePayloadWithinLimit', () => {
    it('rejects a JSON request that reaches the backend limit', () => {
      const padding = 'x'.repeat(MAX_GAME_PAYLOAD_BYTES - 14)
      expect(isFinalizePayloadWithinLimit({ padding })).toBe(false)
      expect(isFinalizePayloadWithinLimit({ padding: padding.slice(1) })).toBe(true)
    })
  })
})
