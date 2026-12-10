# MeetWhere

Different journeys. One fair destination.

MeetWhere helps groups in Singapore find a fair MRT station to meet at based on everyone's estimated travel time, rather than just the midpoint on a map.

## Tech stack

- frontend: React, TypeScript, Vite and Tailwind CSS
- backend: Python and FastAPI
- maps: Leaflet and OpenStreetMap
- deployment: Docker and AWS (planned)

## Getting started

### Backend

From the project root, using Python 3.13:

```powershell
python -m venv .venv
.venv/Scripts/python -m pip install -r backend/requirements.txt
.venv/Scripts/python -m uvicorn backend.app.main:app --reload
```

On macOS or Linux, use `.venv/bin/python` instead.

### Frontend

In a second terminal, using Node.js 22 (22.12 or later):

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

On macOS or Linux, use npm instead of npm.cmd. Vite forwards API requests to the backend on port 8000.

Open http://localhost:5173.

API docs: http://localhost:8000/docs

## Features

- searchable MRT station selector for 2–6 participants
- three meeting point strategies and ranked alternatives
- interactive MRT map with colour-coded journeys and meeting points
- individual travel times, transfers and station-by-station routes
- responsive layout with a schematic map fallback when tiles are unavailable

## How it works

```text
MRT dataset -> weighted graph -> Dijkstra -> FastAPI -> React + Leaflet
```

The MRT network is a weighted graph, with separate nodes for lines and services at interchanges. Transfer edges account for the time needed to change trains.

Dijkstra's algorithm finds the shortest estimated journey from each participant to every reachable station. The meeting point is then ranked based on the selected strategy:

| Strategy | Priority | Tie-breakers |
|---|---|---|
| Fairest | Lowest maximum travel time | Total time, then spread |
| Most efficient | Lowest total travel time | Maximum time, then spread |
| Balanced | Lowest average travel time + spread | Maximum time, then total time |

Spread is the difference between the longest and shortest journeys. Station ID breaks any remaining ties.

MeetWhere supports 2–6 participants and returns up to five meeting stations, with individual routes, travel times and transfer counts.

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Health check |
| GET | /api/stations | MRT stations |
| GET | /api/network | Graph nodes and connections |
| POST | /api/recommend | Meeting station recommendations |

Example request to `/api/recommend`:

```json
{
  "participants": [
    {"id": "1", "origin_station_id": "EW1"},
    {"id": "2", "origin_station_id": "NE18"}
  ],
  "mode": "balanced"
}
```

Available modes: `fairest`, `most_efficient` and `balanced`.

Station IDs can be found at `/api/stations`. Journey routes reference nodes from `/api/network`.

## Data

The dataset covers 146 stations across six MRT lines as of 9 December 2026. Coordinates come from the [Singapore Train Station Coordinates dataset](https://github.com/elliotwutingfeng/singapore_train_station_coordinates), with topology checked against the LTA system map.

Travel times are estimates based on station distances, with a default four-minute transfer penalty. This can be changed using `MEETWHERE_TRANSFER_MINUTES`. Actual train schedules, waiting times, disruptions and exact rail distances are not modelled.

Data sources, licensing and estimation details: [data/sources.md](data/sources.md).

Regenerate the dataset:

```powershell
python scripts/build_dataset.py
```

## Tests

```powershell
.venv/Scripts/python -m pytest
.venv/Scripts/python -m ruff check .
```

Frontend checks (from the frontend directory):

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test:browser
```

Browser tests use Chrome and the local Python virtual environment. They start the Vite and FastAPI servers if they are not already running.
