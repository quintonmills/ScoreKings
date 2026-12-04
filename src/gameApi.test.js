import { describe, expect, it } from 'vitest'
import { parseFinalizeResponse } from './gameApi.js'

describe('parseFinalizeResponse', () => {
  it('accepts three named takeaways per player, including unsupported null values', () => {
    expect(
      parseFinalizeResponse({
        takeaways: [
          {
            playerId: 'p1',
            playerName: 'Marcus',
            clutchProduction: 'Recorded 3 points late.',
            trackedPlayContext: null,
            leverageAngle: 'Supports a focused NIL discussion.',
          },
        ],
        warnings: ['Team records could not be updated.'],
      }),
    ).toEqual({
      takeaways: [
        {
          playerId: 'p1',
          playerName: 'Marcus',
          clutchProduction: 'Recorded 3 points late.',
          trackedPlayContext: null,
          leverageAngle: 'Supports a focused NIL discussion.',
        },
      ],
      warnings: ['Team records could not be updated.'],
    })
  })

  it('rejects malformed or missing takeaway responses', () => {
    expect(
      parseFinalizeResponse({
        takeaways: [
          {
            playerId: 'p1',
            playerName: 'Marcus',
            clutchProduction: 3,
            trackedPlayContext: null,
            leverageAngle: null,
          },
        ],
      }),
    ).toBeNull()
    expect(parseFinalizeResponse({ takeaways: 'not-an-array' })).toBeNull()
    expect(parseFinalizeResponse(null)).toBeNull()
  })
})
