import { useCallback, useRef, useState } from 'react'
import { createFinalizePayload, isFinalizePayloadWithinLimit } from './gamePayload.js'
import { createInitialPlayers, getScore, initialGame, loadGameState } from './gameState.js'
import { useGamePersistence } from './useGamePersistence.js'
import { useGameSubmission } from './useGameSubmission.js'

/** @typedef {import('./gameState.js').GameActionDefinition} GameActionDefinition */

export function useGameController() {
  const [loadedState] = useState(loadGameState)
  const [game, setGame] = useState(() => loadedState.game || initialGame)
  const [players, setPlayers] = useState(() => loadedState.players || createInitialPlayers())
  const [activePlayerId, setActivePlayerId] = useState(
    () => loadedState.activePlayerId || loadedState.players?.[0]?.id || 'p1',
  )
  const [events, setEvents] = useState(() => loadedState.events || [])
  const [startedAt, setStartedAt] = useState(
    () => loadedState.startedAt || new Date().toISOString(),
  )
  const [history, setHistory] = useState(() => loadedState.history || [])
  const [showSetup, setShowSetup] = useState(false)
  const [payload, setPayload] = useState(null)
  const [storageMessage, setStorageMessage] = useState(loadedState.storageError)
  const [customClockEnabled, setCustomClockEnabled] = useState(
    () => loadedState.customClockEnabled || false,
  )
  const [customClockDurationSeconds, setCustomClockDurationSeconds] = useState(
    () => loadedState.customClockDurationSeconds || 10 * 60,
  )
  const clockApiRef = useRef(null)
  const persistence = useGamePersistence(
    {
      game,
      players,
      activePlayerId,
      events,
      startedAt,
      clockSeconds: loadedState.clockSeconds || 0,
      customClockEnabled,
      customClockDurationSeconds,
      history,
    },
    {
      hadLoadError: Boolean(loadedState.storageError),
      setStorageMessage,
      clockApiRef,
    },
  )
  const submission = useGameSubmission()
  const {
    requestState,
    requestMessage,
    playerTakeaways,
    setRequestState,
    setRequestMessage,
    setPlayerTakeaways,
  } = submission

  const activePlayer = players.find((player) => player.id === activePlayerId) || players[0]
  const teamAScore = getScore(players, 'Team A')
  /** @param {GameActionDefinition} action */
  const recordAction = useCallback(
    (action) => {
      if (!activePlayer) return
      const timestamp = new Date().toISOString()
      const clockSeconds = clockApiRef.current?.getClockSeconds() || 0
      setPlayers((currentPlayers) =>
        currentPlayers.map((player) =>
          player.id === activePlayer.id
            ? { ...player, [action.stat]: player[action.stat] + action.amount }
            : player,
        ),
      )
      setEvents((currentEvents) => [
        ...currentEvents,
        {
          period: game.period,
          playerId: activePlayer.id,
          action: action.stat === 'pts' ? `PTS_${action.amount}` : action.stat.toUpperCase(),
          timestamp,
          gameClockSeconds: customClockEnabled
            ? customClockDurationSeconds - clockSeconds
            : clockSeconds,
        },
      ])
      setHistory((currentHistory) => [
        ...currentHistory,
        {
          playerId: activePlayer.id,
          stat: action.stat,
          amount: action.amount,
        },
      ])
    },
    [activePlayer, clockApiRef, customClockEnabled, customClockDurationSeconds, game.period],
  )

  const undoAction = useCallback(() => {
    const lastAction = history.at(-1)
    if (!lastAction) return
    setPlayers((currentPlayers) =>
      currentPlayers.map((player) =>
        player.id === lastAction.playerId
          ? { ...player, [lastAction.stat]: player[lastAction.stat] - lastAction.amount }
          : player,
      ),
    )
    setHistory((currentHistory) => currentHistory.slice(0, -1))
    setEvents((currentEvents) => currentEvents.slice(0, -1))
  }, [history])

  /** @param {'name' | 'jersey'} key @param {string} value */
  const updatePlayer = useCallback(
    (key, value) => {
      setPlayers((currentPlayers) =>
        currentPlayers.map((player) =>
          player.id === activePlayerId ? { ...player, [key]: value } : player,
        ),
      )
    },
    [activePlayerId],
  )

  /** @param {string} playerId */
  const removePlayer = useCallback(
    (playerId) => {
      if (players.length <= 1 || !players.some((player) => player.id === playerId)) return

      const remainingPlayers = players.filter((player) => player.id !== playerId)
      if (activePlayerId === playerId) setActivePlayerId(remainingPlayers[0].id)
      setPlayers(remainingPlayers)
      setEvents((currentEvents) => currentEvents.filter((event) => event.playerId !== playerId))
      setHistory((currentHistory) =>
        currentHistory.filter((action) => action.playerId !== playerId),
      )
    },
    [activePlayerId, players],
  )

  const resetBoard = useCallback(() => {
    persistence.clearSavedGame()
    setGame(initialGame)
    setPlayers(createInitialPlayers())
    setActivePlayerId('p1')
    setEvents([])
    setStartedAt(new Date().toISOString())
    clockApiRef.current?.resetClock()
    setCustomClockEnabled(false)
    setCustomClockDurationSeconds(10 * 60)
    setHistory([])
    setShowSetup(false)
    setPayload(null)
    submission.resetSubmission()
  }, [clockApiRef, persistence.clearSavedGame, submission.resetSubmission])

  const finalizeGame = useCallback(() => {
    const nextPayload = createFinalizePayload({
      player: activePlayer,
      events,
      startedAt,
      completedAt: new Date().toISOString(),
    })
    if (!isFinalizePayloadWithinLimit(nextPayload)) {
      setRequestState('error')
      setRequestMessage('The game request exceeds the backend 14 MB limit.')
      return
    }
    setPlayerTakeaways([])
    setPayload(nextPayload)
    void submission.sendPayload(nextPayload)
  }, [
    activePlayer,
    events,
    setPayload,
    setPlayerTakeaways,
    setRequestMessage,
    setRequestState,
    startedAt,
    submission.sendPayload,
  ])

  const updateClockSettings = useCallback(
    ({ enabled, durationSeconds }) => {
      setCustomClockEnabled(enabled)
      setCustomClockDurationSeconds(durationSeconds)
      clockApiRef.current?.updateClockSettings({ enabled, durationSeconds })
    },
    [clockApiRef],
  )

  return {
    game,
    setGame,
    players,
    activePlayer,
    setActivePlayerId,
    teamAScore,
    clockApiRef,
    clockInitialSeconds: loadedState.clockSeconds || 0,
    clockStartedAt: startedAt,
    onClockStorageError: setStorageMessage,
    customClockEnabled,
    customClockDurationSeconds,
    history,
    showSetup,
    setShowSetup,
    payload,
    setPayload,
    requestState,
    requestMessage,
    playerTakeaways,
    storageMessage,
    recordAction,
    undoAction,
    updatePlayer,
    removePlayer,
    updateClockSettings,
    resetBoard,
    sendPayload: submission.sendPayload,
    finalizeGame,
  }
}
