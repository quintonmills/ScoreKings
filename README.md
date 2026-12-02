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
- Game finalization modal displaying the structured JSON/CSV telemetry payload and sequence summary.
- Idempotent backend ingestion via `POST /api/games/finalize`.
- Responsive, high-contrast interface built for mobile and tablet courtside use without external hardware.

## Tech stack

- React 19
- Vite 8
- CSS

## Source structure

- `src/App.jsx` composes the dashboard and modal components.
- `src/useGameController.js` coordinates game state, persistence, clock, and finalization.
- `src/components/GameBoard.jsx` renders the live game controls and stats.
- `src/components/GameSetupModal.jsx` contains setup, clock, and image-upload controls.
- `src/components/FinalizeModal.jsx` displays the submitted payload and player-specific outreach takeaways.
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
4. In **Game setup**, select a player from the roster to edit their name, jersey, and optional reference photos. All players are assigned to the configured team. A team logo is optional. PNG, JPEG, and WebP images up to 5 MB each are accepted.
6. Select **Finalize game** to send the full box-score payload and request three NIL outreach takeaways per player. Images remain optional and are included when selected.

The game clock counts up from `00:00` by default. To use a countdown, open **Game setup**, enable **Custom countdown**, enter a duration in `MM:SS`, and select **Apply clock settings**. The countdown stops at zero; applying the setting again after it expires restarts it from the configured duration.

## Backend integration

Finalizing a game sends a JSON `POST` request to:

```text
/api/games/finalize
```

The frontend sends requests directly to `https://servercore-pjwe.onrender.com` in both local development and production. Set `VITE_API_BASE_URL` in the frontend hosting service to override the backend origin (use the backend's public origin without `/api/games/finalize`), then redeploy the frontend. In the Render backend's environment settings, set `CORS_ORIGIN` to the exact frontend origin(s), comma-separated and without paths or trailing slashes. For this deployment, use `https://score-kings-ivory.vercel.app,http://localhost:5173`; add any custom domain or Vercel preview origin you use. Save and redeploy the backend after changing it. The backend defaults to allowing `*` if `CORS_ORIGIN` is unset, so check that it hasn't been set to an outdated or misspelled origin.

The request body follows the backend's `/api/games/finalize` contract: it includes `analysisMode: "nil_agent_outreach"`, `gameId`, status and timestamps, location, one `teamName`, all player stats and optional image data URLs, and all recorded events. Each `gameId` is derived from the match's start time and is reused for retries, so separate games do not overwrite the same database record.

Example payload:

```json
{
  "gameId": "game-101",
  "idempotencyKey": "game-101",
  "analysisMode": "nil_agent_outreach",
  "location": "Marietta Rec League",
  "teamName": "Red Team",
  "teamLogo": "data:image/png;base64,...",
  "players": [
    {
      "id": "p1",
      "team": "Team A",
      "jersey": "3",
      "name": "Marcus",
      "pts": 2,
      "reb": 0,
      "ast": 0,
      "stl": 0,
      "blk": 0,
      "to": 0,
      "photos": [
        "data:image/jpeg;base64,...",
        "data:image/jpeg;base64,...",
        "data:image/jpeg;base64,..."
      ]
    }
  ],
  "boxScore": [
    {
      "playerId": "p1",
      "name": "Marcus",
      "jersey": "3",
      "PTS": 2,
      "REB": 0,
      "AST": 0,
      "STL": 0,
      "BLK": 0,
      "TOV": 0
    }
  ]
}
```

The example above shows one player entry; the frontend submits the full roster and stats, both in `players` and in the backend's canonical `boxScore` format. The same per-game identifier is sent as `gameId` and `idempotencyKey` so retries update that game instead of creating duplicates. All players use the configured team name, sent as `teamName`. Game details, player details and stats, the active player, event history, clock, and any uploaded logos/photos are saved to browser `localStorage` as you work. Select **Reset Board** to clear that saved game and return to the defaults. The backend uses the game's events and player stats to return exactly three evidence-grounded takeaways per roster player: clutch production, efficiency and decision-making, and a NIL/scouting angle. Unsupported takeaways are shown as unavailable instead of being invented. Images are optional and are not sent to OpenAI for this analysis. The frontend still enforces the backend's 14 MB request limit.
