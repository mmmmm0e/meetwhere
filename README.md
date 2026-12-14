# MeetWhere

Different journeys. One fair destination.

MeetWhere helps groups in Singapore find a fair MRT station to meet at based on everyone's estimated travel time, rather than just the midpoint on a map.

[Try MeetWhere](https://iqw3fapja6r7jh5o5ktyfgaibu0fjzaw.lambda-url.ap-southeast-1.on.aws/)

## Architecture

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

## Tech stack

- React, TypeScript, Vite and Tailwind CSS
- Python and FastAPI
- Leaflet and OpenStreetMap
- Docker and AWS
