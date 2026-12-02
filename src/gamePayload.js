export const MAX_GAME_PAYLOAD_BYTES = 14 * 1024 * 1024

/** @typedef {import('./gameState.js').Player} Player */
/** @typedef {import('./gameState.js').GameEvent} GameEvent */
/**
 * @typedef {object} FinalizeEvent
 * @property {string} period
 * @property {string} action
 * @property {number} points
 * @property {string} timestamp
 * @property {number} gameClockSeconds
 */
/**
 * @typedef {object} FinalizeStats
 * @property {number} PTS
 * @property {number} REB
 * @property {number} AST
 * @property {number} STL
 * @property {number} BLK
 * @property {number} TOV
 */
/**
 * @typedef {object} FinalizePayload
 * @property {string} playerId
 * @property {string} playerName
 * @property {FinalizeStats} stats
 * @property {FinalizeEvent[]} events
 * @property {{ startedAt: string, completedAt: string }} timestamps
 */

/** @param {FinalizePayload} payload */
export function isFinalizePayloadWithinLimit(payload) {
  return new TextEncoder().encode(JSON.stringify(payload)).byteLength < MAX_GAME_PAYLOAD_BYTES
}

/**
 * @param {object} input
 * @param {Player} input.player
 * @param {GameEvent[]} input.events
 * @param {string} input.startedAt
 * @param {string} input.completedAt
 * @returns {FinalizePayload}
 */
export function createFinalizePayload({ player, events, startedAt, completedAt }) {
  return {
    playerId: player.id,
    playerName: player.name,
    stats: {
      PTS: player.pts,
      REB: player.reb,
      AST: player.ast,
      STL: player.stl,
      BLK: player.blk,
      TOV: player.to,
    },
    events: events
      .filter((event) => event.playerId === player.id)
      .map((event) => ({
        period: event.period,
        action: event.action === 'TO' ? 'TOV' : event.action,
        points: event.action.startsWith('PTS_') ? Number(event.action.slice(4)) : 0,
        timestamp: event.timestamp,
        gameClockSeconds: event.gameClockSeconds,
      })),
    timestamps: { startedAt, completedAt },
  }
}
