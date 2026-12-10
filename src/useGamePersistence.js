import { useCallback, useEffect, useMemo, useRef } from 'react'
import { debounce, GAME_PERSISTENCE_DEBOUNCE_MS } from './debounce.js'
import { GAME_CLOCK_STORAGE_KEY, GAME_STORAGE_KEY } from './gameState.js'

/** @typedef {Omit<import('./gameState.js').GameState, 'version'>} PersistedGameData */

/**
 * @param {PersistedGameData} gameState
 * @param {{
 *   hadLoadError: boolean,
 *   setStorageMessage: (message: string) => void,
 *   clockApiRef: { current: { getClockSeconds: () => number } | null }
 * }} options
 */
export function useGamePersistence(gameState, { hadLoadError, setStorageMessage, clockApiRef }) {
  const skipNextSave = useRef(hadLoadError)
  const gameStateRef = useRef(gameState)
  gameStateRef.current = gameState

  const persistGame = useCallback(() => {
    const {
      game,
      players,
      activePlayerId,
      events,
      startedAt,
      clockSeconds,
      customClockEnabled,
      customClockDurationSeconds,
      history,
    } = gameStateRef.current

    try {
      window.localStorage.setItem(
        GAME_STORAGE_KEY,
        JSON.stringify({
          version: 3,
          game,
          players,
          activePlayerId,
          events,
          startedAt,
          clockSeconds: clockApiRef.current?.getClockSeconds() ?? clockSeconds,
          customClockEnabled,
          customClockDurationSeconds,
          history,
        }),
      )
      setStorageMessage('')
    } catch {
      setStorageMessage('Game data could not be saved in this browser. Check available storage.')
    }
  }, [clockApiRef, setStorageMessage])

  const debouncedPersist = useMemo(
    () => debounce(persistGame, GAME_PERSISTENCE_DEBOUNCE_MS),
    [persistGame],
  )

  const {
    game,
    players,
    activePlayerId,
    events,
    startedAt,
    customClockEnabled,
    customClockDurationSeconds,
    history,
  } = gameState

  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false
      debouncedPersist.cancel()
      return undefined
    }

    debouncedPersist()
    return () => debouncedPersist.cancel()
  }, [
    game,
    players,
    activePlayerId,
    events,
    startedAt,
    customClockEnabled,
    customClockDurationSeconds,
    history,
    debouncedPersist,
  ])

  useEffect(() => {
    const flush = () => debouncedPersist.flush()
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', saveWhenHidden)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', saveWhenHidden)
      flush()
      debouncedPersist.cancel()
    }
  }, [debouncedPersist])

  const clearSavedGame = useCallback(() => {
    debouncedPersist.cancel()
    try {
      window.localStorage.removeItem(GAME_STORAGE_KEY)
      window.localStorage.removeItem(GAME_CLOCK_STORAGE_KEY)
      skipNextSave.current = true
      setStorageMessage('')
    } catch {
      setStorageMessage(
        'Saved game data could not be cleared. The board will still reset, but saved data may return after refresh.',
      )
    }
  }, [debouncedPersist, setStorageMessage])

  return {
    clearSavedGame,
  }
}
