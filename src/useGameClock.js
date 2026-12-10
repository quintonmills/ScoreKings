import { useCallback, useEffect, useRef, useState } from 'react'
import { GAME_CLOCK_STORAGE_KEY } from './gameState.js'

/**
 * @param {{
 *   initialClockSeconds?: number,
 *   initialCustomClockEnabled?: boolean,
 *   initialCustomClockDurationSeconds?: number,
 *   startedAt: string,
 *   onStorageError: (message: string) => void
 * }} options
 */
export function useGameClock({
  initialClockSeconds,
  initialCustomClockEnabled,
  initialCustomClockDurationSeconds,
  startedAt,
  onStorageError,
}) {
  const [clockSeconds, setClockSeconds] = useState(() => initialClockSeconds || 0)
  const [customClockEnabled, setCustomClockEnabled] = useState(
    () => initialCustomClockEnabled || false,
  )
  const [customClockDurationSeconds, setCustomClockDurationSeconds] = useState(
    () => initialCustomClockDurationSeconds || 10 * 60,
  )
  const [isClockRunning, setIsClockRunning] = useState(false)
  const clockSecondsRef = useRef(clockSeconds)
  clockSecondsRef.current = clockSeconds
  const startedAtRef = useRef(startedAt)
  startedAtRef.current = startedAt
  const onStorageErrorRef = useRef(onStorageError)
  onStorageErrorRef.current = onStorageError

  const saveClockCheckpoint = useCallback((seconds, gameStartedAt) => {
    try {
      window.localStorage.setItem(
        GAME_CLOCK_STORAGE_KEY,
        JSON.stringify({
          version: 1,
          startedAt: gameStartedAt,
          clockSeconds: seconds,
        }),
      )
    } catch {
      onStorageErrorRef.current(
        'Game clock could not be saved in this browser. Check available storage.',
      )
    }
  }, [])

  useEffect(() => {
    const saveCurrentClock = () =>
      saveClockCheckpoint(clockSecondsRef.current, startedAtRef.current)
    const saveClockWhenHidden = () => {
      if (document.visibilityState === 'hidden') saveCurrentClock()
    }
    window.addEventListener('pagehide', saveCurrentClock)
    document.addEventListener('visibilitychange', saveClockWhenHidden)
    return () => {
      window.removeEventListener('pagehide', saveCurrentClock)
      document.removeEventListener('visibilitychange', saveClockWhenHidden)
    }
  }, [saveClockCheckpoint])

  useEffect(() => {
    if (isClockRunning) return undefined
    saveClockCheckpoint(clockSecondsRef.current, startedAtRef.current)
    return undefined
  }, [isClockRunning, saveClockCheckpoint])

  useEffect(() => {
    if (!isClockRunning) return undefined
    const intervalId = window.setInterval(() => {
      const nextSeconds = customClockEnabled
        ? Math.max(0, clockSecondsRef.current - 1)
        : clockSecondsRef.current + 1
      clockSecondsRef.current = nextSeconds
      setClockSeconds(nextSeconds)
      if (nextSeconds % 5 === 0) {
        saveClockCheckpoint(nextSeconds, startedAtRef.current)
      }
    }, 1000)
    return () => window.clearInterval(intervalId)
  }, [customClockEnabled, isClockRunning, saveClockCheckpoint])

  useEffect(() => {
    if (customClockEnabled && clockSeconds === 0) setIsClockRunning(false)
  }, [customClockEnabled, clockSeconds])

  const updateClockSettings = useCallback(
    ({ enabled, durationSeconds }) => {
      const nextSeconds = enabled ? durationSeconds : 0
      setIsClockRunning(false)
      setCustomClockEnabled(enabled)
      setCustomClockDurationSeconds(durationSeconds)
      setClockSeconds(nextSeconds)
      saveClockCheckpoint(nextSeconds, startedAtRef.current)
    },
    [saveClockCheckpoint],
  )

  const resetClock = useCallback(() => {
    setClockSeconds(0)
    setCustomClockEnabled(false)
    setCustomClockDurationSeconds(10 * 60)
    setIsClockRunning(false)
    saveClockCheckpoint(0, startedAtRef.current)
  }, [saveClockCheckpoint])

  const getClockSeconds = useCallback(() => clockSecondsRef.current, [])

  return {
    clockSeconds,
    setClockSeconds,
    customClockEnabled,
    customClockDurationSeconds,
    isClockRunning,
    setIsClockRunning,
    updateClockSettings,
    resetClock,
    getClockSeconds,
  }
}
