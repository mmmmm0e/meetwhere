from fastapi import APIRouter, HTTPException, Request

from backend.app.models.schemas import (
    EstimateMetadata,
    NetworkResponse,
    RecommendationRequest,
    RecommendationResponse,
    Station,
)
from backend.app.services.graph import Graph
from backend.app.services.optimisation import recommend

router = APIRouter(prefix="/api")


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/stations", response_model=list[Station])
def stations(request: Request) -> list[Station]:
    graph: Graph = request.app.state.graph
    return sorted(graph.stations.values(), key=lambda station: (station.name.lower(), station.id))


@router.get("/network", response_model=NetworkResponse)
def network(request: Request) -> NetworkResponse:
    graph: Graph = request.app.state.graph
    return NetworkResponse(
        stations=list(graph.stations.values()),
        nodes=list(graph.nodes.values()),
        connections=graph.connections,
        estimate=request.app.state.estimate,
    )


@router.post("/recommend", response_model=RecommendationResponse)
def recommendations(payload: RecommendationRequest, request: Request) -> RecommendationResponse:
    graph: Graph = request.app.state.graph
    estimate: EstimateMetadata = request.app.state.estimate
    try:
        results = recommend(graph, payload.participants, payload.mode)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return RecommendationResponse(mode=payload.mode, recommendations=results, estimate=estimate)
