# ScoreKings Courtside Logger

> 🚀 **Live Demo App:** [https://score-kings-ivory.vercel.app](https://score-kings-ivory.vercel.app)  
> 📄 **Technical Architecture Brief:** [View SaaS Technical Brief & System Architecture](https://quintonmills.github.io/ScoreKings-SaaS-Brief/)

Real-time courtside tracking engine that logs single-player, timestamped basketball event streams—turning live game possessions into structured JSON/CSV telemetry.
## Dashboard

<img width="284" height="512" alt="image" src="https://github.com/user-attachments/assets/2ffb5397-a007-44ac-b579-5a09cb50880b" />



## Features

- Dedicated single-player focus with touch-friendly courtside controls for logging live possession events.
- Game setup for target prospect details, team context, venue location, and quarter or overtime period.
- Chronological, UTC-timestamped event capture for points, rebounds, assists, steals, blocks, and turnovers.
- Instant undo for the most recently logged possession event.
- Automatic browser-local game-state persistence and a **Reset Board** control.
- Game finalization modal displaying evidence-grounded takeaways for the selected player.
- Backend takeaway generation via `POST /api/games/finalize`.
- Responsive, high-contrast interface built for mobile and tablet courtside use without external hardware.

## Tech stack

- React 19
- Vite 8
- CSS

## Source structure

- `src/App.jsx` composes the dashboard and modal components.
- `src/useGameController.js` coordinates game state, persistence, clock, and finalization.
- `src/components/GameBoard.jsx` renders the live game controls and stats.
- `src/components/GameSetupModal.jsx` contains player, team, and clock setup.
- `src/components/FinalizeModal.jsx` displays player-specific outreach takeaways.
- `src/gameState.js` contains game-state defaults, persistence loading, and clock helpers.
- `src/gameApi.js` contains backend URL configuration and takeaway-response validation.

## Getting started

### Requirements

- Node.js 20.19+ or 22.12+
- npm

### Run locally

```bash
git clone https://github.com/YOUR_USERNAME/ScoreKings.git
cd ScoreKings
npm install
npm run dev
```

Open the local URL printed by Vite in your browser.

## Available scripts

```bash
npm run dev      # Start the local development server
npm run build    # Create a production build in dist/
npm run preview  # Preview the production build locally
npm run lint     # Run Oxlint
```

## Using the logger

1. Open **Game setup** to edit player details, the team name, and game location.
2. Select a player from the roster, then tap a stat button to record an action for that player. Repeat for up to five players.
3. Use **Undo last action** to reverse the most recent stat entry.
4. In **Game setup**, select a player from the roster to edit their name and jersey. All players are assigned to the configured team.
5. Select **Finalize game** to send the selected player's stats and events and request three NIL outreach takeaways. The payload includes no team, game-outcome, or per-event player fields.

The game clock counts up from `00:00` by default. To use a countdown, open **Game setup**, enable **Custom countdown**, enter a duration in `MM:SS`, and select **Apply clock settings**. The countdown stops at zero; applying the setting again after it expires restarts it from the configured duration.

## Backend integration

Finalizing a game sends a JSON `POST` request to:

```text
/api/games/finalize
```

The frontend sends requests directly to `https://servercore-pjwe.onrender.com` in both local development and production. Set `VITE_API_BASE_URL` in the frontend hosting service to override the backend origin (use the backend's public origin without `/api/games/finalize`), then redeploy the frontend. In the Render backend's environment settings, set `CORS_ORIGIN` to the exact frontend origin(s), comma-separated and without paths or trailing slashes. For this deployment, use `https://score-kings-ivory.vercel.app,http://localhost:5173`; add any custom domain or Vercel preview origin you use. Save and redeploy the backend after changing it. The backend defaults to allowing `*` if `CORS_ORIGIN` is unset, so check that it hasn't been set to an outdated or misspelled origin.

The request body to `/api/games/finalize` contains the selected player's `playerId`, `playerName`, top-level `stats`, that player's events, and game `timestamps`. Events carry period, action, point value, timestamp, and game-clock seconds. They omit per-event player IDs and score snapshots. The payload has no separate `gameId` or `idempotencyKey`, and no team or game-outcome fields. No image data is collected, sent, or stored.

Example payload:

```json
{
  "playerId": "p1",
  "playerName": "Nuke",
  "stats": {
    "PTS": 5,
    "REB": 0,
    "AST": 1,
    "STL": 0,
    "BLK": 1,
    "TOV": 0
  },
  "events": [
    {
      "period": "Q1",
      "action": "PTS_3",
      "points": 3,
      "timestamp": "2026-12-02T21:39:56.094Z",
      "gameClockSeconds": 1
    },
    {
      "period": "Q1",
      "action": "BLK",
      "points": 0,
      "timestamp": "2026-12-02T21:50:08.541Z",
      "gameClockSeconds": 581
    }
  ],
  "timestamps": {
    "startedAt": "2026-12-02T21:39:44.455Z",
    "completedAt": "2026-12-02T21:50:08.957Z"
  }
}
```

Only events belonging to the selected player are submitted. Game details, player details and stats, the active player, event history, and clock are saved to browser `localStorage` as you work. Earlier saved games are migrated without their image uploads. Select **Reset Board** to clear that saved game and return to the defaults. The backend returns three takeaways for this player: clutch production, tracked play context, and a NIL/scouting angle. Unsupported takeaways are shown as unavailable rather than invented. The frontend still enforces the backend's 14 MB request limit.
