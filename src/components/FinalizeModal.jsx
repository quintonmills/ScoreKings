import { memo } from 'react'

const takeawayLabels = {
  clutchProduction: 'Clutch production',
  trackedPlayContext: 'Tracked play context',
  leverageAngle: 'NIL/scouting angle',
}

function formatTakeaway(value) {
  if (typeof value !== 'string' || !value.trim() || /^null$/i.test(value.trim())) {
    return 'Not enough supported game data for this takeaway.'
  }
  return value.trim()
}

function FinalizeModal({
  playerTakeaways,
  requestState,
  requestMessage,
  onRetry,
  onClose,
}) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="modal finalize-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="finalize-title"
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">GAME COMPLETE</span>
            <h2 id="finalize-title">Final box score</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close final score"
          >
            ×
          </button>
        </div>
        <div className={`request-status status-${requestState}`} role="status">
          <span className="status-indicator" />
          <div>
            <strong>
              {requestState === 'sending'
                ? 'Sending game data'
                : requestState === 'success'
                  ? 'Game sent successfully'
                  : 'Finalization failed'}
            </strong>
            <p>{requestMessage}</p>
          </div>
          {requestState === 'error' && (
            <button type="button" className="retry-button" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
        {playerTakeaways.length > 0 && (
          <section className="generated-takeaways" aria-label="NIL outreach takeaways">
            <h3>Key takeaways for agent outreach</h3>
            <div className="takeaway-player-list">
              {playerTakeaways.map((player) => (
                <article className="takeaway-player-card" key={player.playerId}>
                  <h4>{player.playerName}</h4>
                  <dl>
                    {Object.entries(takeawayLabels).map(([field, label]) => (
                      <div className="takeaway-item" key={field}>
                        <dt>{label}</dt>
                        <dd>{formatTakeaway(player[field])}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </div>
          </section>
        )}
        <div className="modal-footer">
          <span>Evidence-grounded game analysis for outreach.</span>
          <button type="button" className="primary-button" onClick={onClose}>
            Done <span>✓</span>
          </button>
        </div>
      </section>
    </div>
  )
}

export default memo(FinalizeModal)
