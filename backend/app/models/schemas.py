from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Line = Literal["NSL", "EWL", "NEL", "CCL", "DTL", "TEL"]
Mode = Literal["fairest", "most_efficient", "balanced"]
Identifier = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class Station(Model):
    id: str
    name: str
    latitude: float = Field(ge=1.2, le=1.5)
    longitude: float = Field(ge=103.5, le=104)
    lines: tuple[Line, ...] = Field(min_length=1)
    codes: tuple[str, ...] = Field(min_length=1)


class GraphNode(Model):
    id: str
    station_id: str
    line_id: Line
    code: str
    service_id: str


class Connection(Model):
    from_node: str
    to_node: str
    estimated_minutes: float = Field(gt=0, allow_inf_nan=False)
    connection_type: Literal["rail", "transfer"]


class Participant(Model):
    id: Identifier
    name: str | None = Field(default=None, max_length=100)
    origin_station_id: Identifier


class Journey(Model):
    participant_id: str
    origin_station_id: str
    destination_station_id: str
    estimated_minutes: float
    transfer_count: int
    route: list[str]


class Recommendation(Model):
    station_id: str
    journeys: list[Journey]
    average_minutes: float
    maximum_minutes: float
    total_minutes: float
    time_difference: float
    optimisation_score: float


class RecommendationRequest(Model):
    participants: list[Participant] = Field(min_length=2, max_length=6)
    mode: Mode = "fairest"


class EstimateMetadata(Model):
    snapshot_date: str = "2026-12-09"
    live: bool = False
    transfer_minutes: float
    rail_speed_kmh: float = 35
    rail_overhead_minutes: float = 0.75
    disclaimer: str = (
        "Estimated, non-live journeys using schematic rail distances. "
        "Excludes waiting times, disruptions and door-to-door travel."
    )


class NetworkResponse(Model):
    stations: list[Station]
    nodes: list[GraphNode]
    connections: list[Connection]
    estimate: EstimateMetadata


class RecommendationResponse(Model):
    mode: Mode
    recommendations: list[Recommendation]
    estimate: EstimateMetadata
