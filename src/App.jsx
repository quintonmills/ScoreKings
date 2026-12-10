import { useCallback } from 'react'
import GameBoard from './components/GameBoard.jsx'
import FinalizeModal from './components/FinalizeModal.jsx'
import GameSetupModal from './components/GameSetupModal.jsx'
import { useGameController } from './useGameController.js'
import './App.css'

function App() {
  const gameController = useGameController()
  const openSetup = useCallback(
    () => gameController.setShowSetup(true),
    [gameController.setShowSetup],
  )
  const closeSetup = useCallback(
    () => gameController.setShowSetup(false),
    [gameController.setShowSetup],
  )
  const retryFinalize = useCallback(
    () => void gameController.sendPayload(gameController.payload),
    [gameController.payload, gameController.sendPayload],
  )
  const closeFinalize = useCallback(
    () => gameController.setPayload(null),
    [gameController.setPayload],
  )

  return (
    <>
      <GameBoard {...gameController} onOpenSetup={openSetup} />
      {gameController.showSetup && (
        <GameSetupModal
          game={gameController.game}
          players={gameController.players}
          player={gameController.activePlayer}
          activePlayerNumber={
            gameController.players.findIndex(
              (player) => player.id === gameController.activePlayer.id,
            ) + 1
          }
          customClockEnabled={gameController.customClockEnabled}
          customClockDurationSeconds={gameController.customClockDurationSeconds}
          onClockSettingsChange={gameController.updateClockSettings}
          onGameChange={gameController.setGame}
          onPlayerChange={gameController.updatePlayer}
          onPlayerSelect={gameController.setActivePlayerId}
          onPlayerRemove={gameController.removePlayer}
          onClose={closeSetup}
        />
      )}
      {gameController.payload && (
        <FinalizeModal
          playerTakeaways={gameController.playerTakeaways}
          requestState={gameController.requestState}
          requestMessage={gameController.requestMessage}
          onRetry={retryFinalize}
          onClose={closeFinalize}
        />
      )}
    </>
  )
}

export default App
