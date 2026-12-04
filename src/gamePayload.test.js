import { describe, expect, it } from 'vitest'
import {
  createFinalizePayload,
  isFinalizePayloadWithinLimit,
  MAX_GAME_PAYLOAD_BYTES,
} from './gamePayload.js'

describe('createFinalizePayload', () => {
  it('creates a lean payload for one player and omits internal event ownership and score', () => {
    const payload = createFinalizePayload({
      player: {
        id: 'p1',
        team: 'Team A',
        jersey: '3',
        name: 'Nuke',
        pts: 7,
        reb: 0,
        ast: 1,
        stl: 0,
        blk: 1,
        to: 0,
      },
      events: [
        {
          period: 'Q1',
          playerId: 'p1',
          action: 'PTS_3',
          timestamp: '2026-12-02T21:39:56.094Z',
          gameClockSeconds: 1,
          resultingScore: { teamA: 3, teamB: 0 },
        },
        {
          period: 'Q1',
          playerId: 'p1',
          action: 'PTS_2',
          timestamp: '2026-12-02T21:39:57.805Z',
          gameClockSeconds: 3,
          resultingScore: { teamA: 5, teamB: 0 },
        },
        {
          period: 'Q1',
          playerId: 'p1',
          action: 'PTS_2',
          timestamp: '2026-12-02T21:39:58.405Z',
          gameClockSeconds: 4,
          resultingScore: { teamA: 7, teamB: 0 },
        },
        {
          period: 'Q1',
          playerId: 'p1',
          action: 'AST',
          timestamp: '2026-12-02T21:39:59.067Z',
          gameClockSeconds: 4,
          resultingScore: { teamA: 5, teamB: 0 },
        },
        {
          period: 'Q1',
          playerId: 'p1',
          action: 'BLK',
          timestamp: '2026-12-02T21:50:08.541Z',
          gameClockSeconds: 581,
          resultingScore: { teamA: 5, teamB: 0 },
        },
        {
          period: 'Q1',
          playerId: 'p2',
          action: 'PTS_2',
          timestamp: '2026-12-02T21:50:09.541Z',
          gameClockSeconds: 582,
          resultingScore: { teamA: 7, teamB: 0 },
        },
      ],
      startedAt: '2026-12-02T21:39:44.455Z',
      completedAt: '2026-12-02T21:50:08.957Z',
    })

    expect(payload).toEqual({
      playerId: 'p1',
      playerName: 'Nuke',
      stats: { PTS: 7, REB: 0, AST: 1, STL: 0, BLK: 1, TOV: 0 },
      events: [
        {
          period: 'Q1',
          action: 'PTS_3',
          points: 3,
          timestamp: '2026-12-02T21:39:56.094Z',
          gameClockSeconds: 1,
        },
        {
          period: 'Q1',
          action: 'PTS_2',
          points: 2,
          timestamp: '2026-12-02T21:39:57.805Z',
          gameClockSeconds: 3,
        },
        {
          period: 'Q1',
          action: 'PTS_2',
          points: 2,
          timestamp: '2026-12-02T21:39:58.405Z',
          gameClockSeconds: 4,
        },
        {
          period: 'Q1',
          action: 'AST',
          points: 0,
          timestamp: '2026-12-02T21:39:59.067Z',
          gameClockSeconds: 4,
        },
        {
          period: 'Q1',
          action: 'BLK',
          points: 0,
          timestamp: '2026-12-02T21:50:08.541Z',
          gameClockSeconds: 581,
        },
      ],
      timestamps: {
        startedAt: '2026-12-02T21:39:44.455Z',
        completedAt: '2026-12-02T21:50:08.957Z',
      },
    })
    expect(payload).not.toHaveProperty('gameId')
    expect(payload).not.toHaveProperty('idempotencyKey')
    expect(payload).not.toHaveProperty('teamName')
    expect(payload).not.toHaveProperty('location')
    expect(payload).not.toHaveProperty('status')
    expect(payload).not.toHaveProperty('metadata')
    expect(payload).not.toHaveProperty('media')
    expect(payload).not.toHaveProperty('generatedMedia')
    expect(payload).not.toHaveProperty('resultingScore')
    expect(
      payload.events.every((event) => !('playerId' in event) && !('resultingScore' in event)),
    ).toBe(true)
  })

  it('normalizes turnovers to TOV in the event stream', () => {
    const payload = createFinalizePayload({
      player: {
        id: 'p1',
        team: 'Team A',
        jersey: '3',
        name: 'Nuke',
        pts: 0,
        reb: 0,
        ast: 0,
        stl: 0,
        blk: 0,
        to: 1,
      },
      events: [
        {
          period: 'Q1',
          playerId: 'p1',
          action: 'TO',
          timestamp: '2026-12-02T21:39:56.094Z',
          gameClockSeconds: 1,
        },
      ],
      startedAt: '2026-12-02T21:39:44.455Z',
      completedAt: '2026-12-02T21:50:08.957Z',
    })

    expect(payload.events[0]).toMatchObject({ action: 'TOV', points: 0 })
  })

  describe('isFinalizePayloadWithinLimit', () => {
    it('rejects a JSON request that reaches the backend limit', () => {
      const padding = 'x'.repeat(MAX_GAME_PAYLOAD_BYTES - 14)
      expect(isFinalizePayloadWithinLimit({ padding })).toBe(false)
      expect(isFinalizePayloadWithinLimit({ padding: padding.slice(1) })).toBe(true)
    })
  })
})
