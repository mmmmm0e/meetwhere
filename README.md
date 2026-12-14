# MeetWhere

Different journeys. One fair destination.

MeetWhere helps groups in Singapore find a fair MRT station to meet at based on everyone's estimated travel time, rather than just the midpoint on a map.

[Try MeetWhere](https://iqw3fapja6r7jh5o5ktyfgaibu0fjzaw.lambda-url.ap-southeast-1.on.aws/)

## Screenshots

![MeetWhere desktop planner and meeting recommendations](docs/screenshots/desktop.png)

[View mobile screenshot](docs/screenshots/mobile.png)

Both screenshots show [the live app](https://iqw3fapja6r7jh5o5ktyfgaibu0fjzaw.lambda-url.ap-southeast-1.on.aws/) with Pasir Ris and Punggol Coast as the starting stations.

## Tech stack

- frontend: React, TypeScript, Vite and Tailwind CSS
- backend: Python and FastAPI
- maps: Leaflet and OpenStreetMap
- deployment: Docker, GitHub Actions and AWS Lambda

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

### Docker

The production container serves the frontend and API on the same port. From the project root:

```powershell
docker build --platform linux/amd64 --provenance=false -t meetwhere:local .
docker run -d --rm --name meetwhere-local -p 127.0.0.1:8000:8000 --env-file .env.example meetwhere:local
python scripts/smoke_test.py
```

Open http://localhost:8000. To stop the container:

```powershell
docker stop meetwhere-local
```

The only application setting is `MEETWHERE_TRANSFER_MINUTES` (default 4, range 0.01 to 120).

## Features

- searchable MRT station selector for 2–6 participants
- three meeting point strategies and ranked alternatives
- interactive MRT map with colour-coded journeys and meeting points
- individual travel times, transfers and station-by-station routes
- responsive layout with a schematic map fallback when tiles are unavailable

## How it works

```mermaid
flowchart LR
    browser["Browser · React + Leaflet"] -->|"HTTPS · page and API requests"| url["Lambda Function URL"]
    url --> lambda["AWS Lambda · Singapore"]
    lambda --> fastapi["Mangum + FastAPI"]
    fastapi --> frontend["Built React app"]
    fastapi --> routes["Dijkstra and station ranking"]
    data["Packaged MRT dataset"] --> routes
    browser -->|"Map tiles"| osm["OpenStreetMap"]
```

One Lambda ZIP contains the built React app, FastAPI and the MRT dataset. The same HTTPS URL serves the page and API. FastAPI uses Dijkstra's algorithm to estimate each person's shortest trip, then ranks meeting stations by the strategy the group picks.

The MRT network is a weighted graph, with separate nodes for lines and services at interchanges. Transfer edges account for the time needed to change trains.

Dijkstra's algorithm finds the shortest estimated journey from each participant to every reachable station. All platforms at the origin start at zero cost, and the cheapest arrival platform is used. The meeting point is then ranked based on the selected strategy:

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

The station data is distributed under the [Singapore Open Data Licence v1.0](https://data.gov.sg/open-data-licence). Map tiles and map data are attributed to [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

Data sources and transformation details: [data/sources.md](data/sources.md).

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

To run browser tests against a running production container instead of the development servers:

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://127.0.0.1:8000'
npm.cmd run test:browser
Remove-Item Env:PLAYWRIGHT_BASE_URL
```

GitHub Actions checks the backend, frontend, production image, HTTP smoke test, Lambda package and desktop/mobile browser tests on pushes and pull requests.

## Deployment

The AWS configuration uses Lambda in Singapore with a public HTTPS Function URL. The frontend and FastAPI backend are packaged together as a ZIP. There is no always-running server or container registry. Typical small demo usage can remain within the monthly Free Tier, but public traffic can incur charges.

Build the Lambda deployment package:

```powershell
docker build --platform linux/amd64 --provenance=false --target lambda-zip --output type=local,dest=dist .
```

See [AWS Lambda pricing](https://aws.amazon.com/lambda/pricing/) and check your account-wide usage.

See [infrastructure/README.md](infrastructure/README.md) for the deployment commands, IAM permissions, monitoring and teardown.

## Limitations and future improvements

- MRT-only routing; no buses, LRT, walking directions or live train timings
- rail distances are schematic and transfer costs are estimates
- update the dataset when new stations open, starting with TEL5 and DTL3e on 26 December 2026
- improve travel-time estimates using licensed timetable data when available
- consider rate limiting and monitoring if public usage grows
