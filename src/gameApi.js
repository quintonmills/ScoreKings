const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')
  || 'https://servercore-pjwe.onrender.com'

export const finalizeEndpoint = `${apiBaseUrl}/api/games/finalize`

/**
 * @typedef {object} PlayerTakeaways
 * @property {string} playerId
 * @property {string} playerName
 * @property {string | null} clutchProduction
 * @property {string | null} efficiencyAndDecisionMaking
 * @property {string | null} leverageAngle
 */
/**
 * @typedef {object} FinalizeResponse
 * @property {PlayerTakeaways[]} takeaways
 * @property {string[]} [warnings]
 */

const takeawayFields = [
  'clutchProduction',
  'efficiencyAndDecisionMaking',
  'leverageAngle',
]

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * @param {unknown} value
 * @returns {value is PlayerTakeaways}
 */
function isPlayerTakeaways(value) {
  return isRecord(value)
    && typeof value.playerId === 'string'
    && typeof value.playerName === 'string'
    && takeawayFields.every((field) => value[field] === null || typeof value[field] === 'string')
}

/**
 * @param {unknown} value
 * @returns {FinalizeResponse | null}
 */
export function parseFinalizeResponse(value) {
  if (!isRecord(value)) return null
  if (!Array.isArray(value.takeaways) || !value.takeaways.every(isPlayerTakeaways)) return null
  if (value.warnings !== undefined && (
    !Array.isArray(value.warnings) || !value.warnings.every((warning) => typeof warning === 'string')
  )) return null
  return {
    takeaways: value.takeaways,
    ...(value.warnings ? { warnings: value.warnings } : {}),
  }
}
