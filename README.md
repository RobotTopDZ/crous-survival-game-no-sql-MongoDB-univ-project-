# Crous Fork Survival × MongoDB

A browser-based 3D FPS that demonstrates real-time NoSQL persistence using MongoDB. Built as a university project to showcase how game events are captured and stored live in a document database.

## Overview

Players choose a character, buy weapons, select a map, and fight through Crous residence-themed levels. Every in-game action — shots fired, enemies killed, items picked up, purchases, wins and losses — is written to MongoDB in real time and visible in MongoDB Compass as it happens.

## Tech Stack

- **Frontend** — Three.js + Physijs (WebGL 3D engine in the browser)
- **Backend** — Node.js + Express
- **Database** — MongoDB 7.x (`gameDB`)

## MongoDB Collections

| Collection | Description |
|---|---|
| `joueurs` | Player profiles |
| `inventaires` | Player inventories |
| `catalogueObjets` | Available weapons and items |
| `transactionsAchats` | Weapon purchases from the shop |
| `cartesJeu` | Map definitions with monster rosters |
| `parties` | Game sessions with outcome (victoire / defaite) |
| `evenementsTelemetrie` | All in-game events (kill, shoot, death, item pickup…) |

## Getting Started

**Requirements:** Node.js, MongoDB running on `localhost:27017`

```bash
npm install
npm start
```

Open [http://localhost:3000/game.html](http://localhost:3000/game.html)

The database seeds automatically on first start.

## Game Flow

1. **Choose a character** — Oussama, Louis, Hasna, or Emilie
2. **Buy a weapon** — Fork Standard (free), Heated Forks (900 cr), Plasma Forks (2000 cr)
3. **Select a map** — 5 Crous-themed levels with varying difficulty
4. **Play** — Kill all enemies to win, survive or lose

## Maps

| Map | Theme |
|---|---|
| La Cafétéria | Starter level |
| Le Couloir des Résidences | Narrow corridors |
| Le Dépôt des Poubelles | Technical basement |
| La Salle des Machines | Engine room |
| L'Arène NoSQL | NoSQL demo arena |

## Enemies

- **Robot** — Speed 4.0, HP 50
- **Kafar** — Speed 7.5, HP 150, scaled 1.3×

## API Endpoints

| Method | Route | Description |
|---|---|---|
| POST | `/api/session/start` | Start a game session |
| POST | `/api/session/end` | End a session with outcome |
| POST | `/api/event` | Log a telemetry event |
| POST | `/api/transaction` | Record a weapon purchase |
| GET | `/api/events/live` | Latest events feed |
| GET | `/api/stats` | Aggregate stats |
| GET | `/api/leaderboard` | Top players |

## Team

Oussama · Louis · Hasna · Emilie — L3 Informatique
