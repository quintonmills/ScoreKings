import { memo, useEffect, useState } from 'react'
import { formatGameClock, parseGameClock } from '../gameState.js'

function TeamEditor({ team, title, onTeamNameChange, onTeamNameBlur }) {
  return (
    <section className="team-editor">
      <div className="editor-heading">
        <span className={`team-dot ${team === 'Team A' ? 'team-a-dot' : 'team-b-dot'}`} />
        <h3>{title}</h3>
      </div>
      <label className="field-label">
        Team name
        <input
          value={title}
          onChange={(event) => onTeamNameChange(event.target.value)}
          onBlur={onTeamNameBlur}
          placeholder="Team name"
        />
      </label>
    </section>
  )
}

function AthleteEditor({ player, playerNumber, onPlayerChange, onPlayerBlur }) {
  return (
    <section className="athlete-editor" aria-labelledby="player-details-title">
      <div className="editor-heading">
        <h3 id="player-details-title">Player {playerNumber} details</h3>
      </div>
      <div className="game-fields athlete-fields">
        <label className="field-label">
          Player name
          <input
            value={player.name}
            onChange={(event) => onPlayerChange('name', event.target.value)}
            onBlur={onPlayerBlur}
          />
        </label>
        <label className="field-label">
          Jersey number
          <input
            value={player.jersey}
            onChange={(event) => onPlayerChange('jersey', event.target.value)}
            onBlur={onPlayerBlur}
          />
        </label>
      </div>
    </section>
  )
}

function GameSetupModal({
  game,
  players,
  player,
  activePlayerNumber,
  customClockEnabled,
  customClockDurationSeconds,
  onClockSettingsChange,
  onGameChange,
  onPlayerChange,
  onPlayerSelect,
  onPlayerRemove,
  onClose,
}) {
  const [location, setLocation] = useState(game.location)
  const [teamA, setTeamA] = useState(game.teamA)
  const [playerName, setPlayerName] = useState(player.name)
  const [jersey, setJersey] = useState(player.jersey)
  const [enableCustomClock, setEnableCustomClock] = useState(customClockEnabled)
  const [clockDurationInput, setClockDurationInput] = useState(
    formatGameClock(customClockDurationSeconds),
  )
  const [clockDurationError, setClockDurationError] = useState('')

  useEffect(() => {
    setLocation(game.location)
    setTeamA(game.teamA)
  }, [game.location, game.teamA])

  useEffect(() => {
    setPlayerName(player.name)
    setJersey(player.jersey)
  }, [player.id, player.name, player.jersey])

  const commitGameDetails = () => {
    if (location === game.location && teamA === game.teamA) return
    onGameChange({ ...game, location, teamA })
  }

  const commitPlayerDetails = () => {
    if (playerName !== player.name) onPlayerChange('name', playerName)
    if (jersey !== player.jersey) onPlayerChange('jersey', jersey)
  }

  const commitSetup = () => {
    commitGameDetails()
    commitPlayerDetails()
  }

  const applyClockSettings = (event) => {
    event.preventDefault()
    if (!enableCustomClock) {
      onClockSettingsChange({ enabled: false, durationSeconds: customClockDurationSeconds })
      setClockDurationError('')
      return
    }

    const durationSeconds = parseGameClock(clockDurationInput)
    if (durationSeconds === null) {
      setClockDurationError('Enter a duration from 00:01 to 99:59 in MM:SS format.')
      return
    }

    onClockSettingsChange({ enabled: true, durationSeconds })
    setClockDurationInput(formatGameClock(durationSeconds))
    setClockDurationError('')
  }

  const visiblePlayers = players.map((rosterPlayer) =>
    rosterPlayer.id === player.id ? { ...rosterPlayer, name: playerName, jersey } : rosterPlayer,
  )

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="modal setup-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="setup-title"
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">BEFORE TIP-OFF</span>
            <h2 id="setup-title">Game setup</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={() => {
              commitSetup()
              onClose()
            }}
            aria-label="Close setup"
          >
            ×
          </button>
        </div>
        <div className="game-fields setup-game-fields">
          <label className="field-label">
            Location
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              onBlur={commitGameDetails}
            />
          </label>
        </div>
        <form className="custom-clock-settings" onSubmit={applyClockSettings}>
          <div className="custom-clock-heading">
            <div>
              <h3>Game clock</h3>
              <p>Off counts up from 00:00.</p>
            </div>
            <label className="custom-clock-toggle">
              <span>Custom countdown</span>
              <input
                type="checkbox"
                role="switch"
                aria-label="Enable custom countdown"
                checked={enableCustomClock}
                onChange={(event) => setEnableCustomClock(event.target.checked)}
              />
            </label>
          </div>
          {enableCustomClock && (
            <label className="field-label custom-clock-duration">
              Countdown duration (MM:SS)
              <input
                aria-label="Custom countdown duration (MM:SS)"
                inputMode="numeric"
                pattern="[0-9]{1,2}:[0-5][0-9]"
                placeholder="10:00"
                value={clockDurationInput}
                onChange={(event) => setClockDurationInput(event.target.value)}
                aria-invalid={Boolean(clockDurationError)}
                aria-describedby={clockDurationError ? 'custom-clock-error' : undefined}
              />
              {clockDurationError && (
                <span id="custom-clock-error" className="custom-clock-error" role="alert">
                  {clockDurationError}
                </span>
              )}
            </label>
          )}
          <button type="submit" className="clock-settings-button">
            Apply clock settings
          </button>
        </form>
        <section className="setup-player-picker" aria-label="Choose a player to edit">
          <h3>Players</h3>
          <div className="setup-player-options">
            {visiblePlayers.map((rosterPlayer, index) => {
              const rosterPlayerName = rosterPlayer.name || `Player ${index + 1}`
              const isSelected = rosterPlayer.id === player.id
              return (
                <div className="setup-player-option" key={rosterPlayer.id}>
                  <button
                    type="button"
                    className={`setup-player-choice ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      commitPlayerDetails()
                      onPlayerSelect(rosterPlayer.id)
                    }}
                  >
                    <span>
                      #{rosterPlayer.jersey || '—'} {rosterPlayerName}
                    </span>
                    <small>{teamA}</small>
                  </button>
                  <button
                    type="button"
                    className="remove-player"
                    aria-label={`Remove ${rosterPlayerName}`}
                    title={
                      players.length === 1
                        ? 'At least one player must remain'
                        : `Remove ${rosterPlayerName}`
                    }
                    disabled={players.length === 1}
                    onClick={() => {
                      commitSetup()
                      onPlayerRemove(rosterPlayer.id)
                    }}
                  >
                    ×
                  </button>
                </div>
              )
            })}
          </div>
        </section>
        <AthleteEditor
          player={{ ...player, name: playerName, jersey }}
          playerNumber={activePlayerNumber}
          onPlayerChange={(key, value) => {
            if (key === 'name') setPlayerName(value)
            if (key === 'jersey') setJersey(value)
          }}
          onPlayerBlur={commitPlayerDetails}
        />
        <div className="team-editors">
          <TeamEditor
            team="Team A"
            title={teamA}
            onTeamNameChange={setTeamA}
            onTeamNameBlur={commitGameDetails}
          />
        </div>
        <div className="modal-footer">
          <span>Typing stays in this form until you leave a field or save.</span>
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              commitSetup()
              onClose()
            }}
          >
            Save and close <span>→</span>
          </button>
        </div>
      </section>
    </div>
  )
}

export default memo(GameSetupModal)
