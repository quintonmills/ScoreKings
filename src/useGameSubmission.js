import { useState } from 'react'
import { finalizeEndpoint, parseFinalizeResponse } from './gameApi.js'

/** @typedef {import('./gamePayload.js').FinalizePayload} FinalizePayload */
/** @typedef {import('./gameApi.js').PlayerTakeaways} PlayerTakeaways */

export function useGameSubmission() {
  const [requestState, setRequestState] = useState('idle')
  const [requestMessage, setRequestMessage] = useState('')
  /** @type {[PlayerTakeaways[], import('react').Dispatch<import('react').SetStateAction<PlayerTakeaways[]>>]} */
  const [playerTakeaways, setPlayerTakeaways] = useState([])

  /** @param {FinalizePayload} nextPayload */
  const sendPayload = async (nextPayload) => {
    setRequestState('sending')
    if (!finalizeEndpoint) {
      setRequestState('error')
      setRequestMessage('Set VITE_API_BASE_URL to your deployed backend URL in Render, then redeploy the frontend.')
      return
    }
    setRequestMessage(`Posting to ${finalizeEndpoint}…`)
    try {
      const response = await fetch(finalizeEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextPayload),
      })
      if (!response.ok) {
        setRequestState('error')
        setRequestMessage(`The server responded with ${response.status} ${response.statusText || ''}.`.trim())
        return
      }
      const responseText = await response.text()
      let responseBody
      try {
        responseBody = parseFinalizeResponse(JSON.parse(responseText))
      } catch {
        responseBody = null
      }
      const expectedPlayerIds = nextPayload.players.map((player) => player.id).sort()
      const returnedPlayerIds = responseBody?.takeaways.map(({ playerId }) => playerId).sort()
      if (
        !responseBody
        || expectedPlayerIds.length !== returnedPlayerIds?.length
        || expectedPlayerIds.some((playerId, index) => playerId !== returnedPlayerIds[index])
      ) {
        setPlayerTakeaways([])
        setRequestState('error')
        setRequestMessage('The server accepted the game but did not return valid takeaways for every player.')
        return
      }
      setPlayerTakeaways(responseBody.takeaways)
      setRequestState('success')
      setRequestMessage([
        `Generated three takeaways for ${responseBody.takeaways.length} ${responseBody.takeaways.length === 1 ? 'player' : 'players'}.`,
        ...(responseBody.warnings || []),
      ].join(' '))
    } catch (error) {
      setRequestState('error')
      setRequestMessage(error instanceof TypeError
        ? `Could not reach ${new URL(finalizeEndpoint).origin}. Check that the Render service is available and its CORS_ORIGIN allows this frontend's exact origin.`
        : error instanceof Error ? error.message : 'The request failed. Check that the backend is running.')
    }
  }

  const resetSubmission = () => {
    setRequestState('idle')
    setRequestMessage('')
    setPlayerTakeaways([])
  }

  return {
    requestState,
    requestMessage,
    playerTakeaways,
    setRequestState,
    setRequestMessage,
    setPlayerTakeaways,
    sendPayload,
    resetSubmission,
  }
}
