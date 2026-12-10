import { memo, useImperativeHandle } from 'react'
import { formatGameClock } from '../gameState.js'
import { useGameClock } from '../useGameClock.js'

function GameClock({
  clockApiRef,
  initialClockSeconds,
  initialCustomClockEnabled,
  initialCustomClockDurationSeconds,
  startedAt,
  onStorageError,
}) {
  const clock = useGameClock({
    initialClockSeconds,
    initialCustomClockEnabled,
    initialCustomClockDurationSeconds,
    startedAt,
    onStorageError,
  })

  useImperativeHandle(
    clockApiRef,
    () => ({
      getClockSeconds: clock.getClockSeconds,
      updateClockSettings: clock.updateClockSettings,
      resetClock: clock.resetClock,
    }),
    [clock.getClockSeconds, clock.resetClock, clock.updateClockSettings],
  )

  return (
    <>
      <div className="clock-readout">
        <div className="game-clock" aria-live="off">
          <span className={`clock-dot ${clock.isClockRunning ? 'is-running' : ''}`} />
          {formatGameClock(clock.clockSeconds)}
        </div>
        <span className="clock-caption">GAME CLOCK</span>
      </div>
      <button
        className="clock-control"
        type="button"
        onClick={() => {
          if (!clock.isClockRunning && clock.customClockEnabled && clock.clockSeconds === 0) {
            clock.setClockSeconds(clock.customClockDurationSeconds)
          }
          clock.setIsClockRunning((running) => !running)
        }}
        aria-label={clock.isClockRunning ? 'Pause game clock' : 'Start game clock'}
      >
        {clock.isClockRunning ? 'Pause' : clock.clockSeconds > 0 ? 'Resume' : 'Start'}
      </button>
    </>
  )
}

export default memo(GameClock)
