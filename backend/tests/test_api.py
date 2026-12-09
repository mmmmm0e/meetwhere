import pytest
from fastapi.testclient import TestClient

from backend.app.main import app


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


def payload(count=2):
    return {
        "participants": [
            {"id": str(i), "origin_station_id": "EW1" if i % 2 else "NE18"} for i in range(count)
        ],
        "mode": "balanced",
    }


def test_get_endpoints(client):
    assert client.get("/api/health").json() == {"status": "ok"}
    stations = client.get("/api/stations").json()
    network = client.get("/api/network").json()
    assert len(stations) == 146
    assert {s["id"] for s in stations} == {s["id"] for s in network["stations"]}
    assert network["estimate"]["live"] is False
    assert network["estimate"]["snapshot_date"] == "2026-12-09"
    assert len(network["nodes"]) == 178


@pytest.mark.parametrize("count", [2, 6])
@pytest.mark.parametrize("mode", ["balanced", "fairest", "most_efficient"])
def test_recommendation_endpoint(client, count, mode):
    body = payload(count)
    body["mode"] = mode
    response = client.post("/api/recommend", json=body)
    assert response.status_code == 200
    data = response.json()
    assert data["mode"] == mode
    assert len(data["recommendations"]) == 5
    assert all(len(r["journeys"]) == count for r in data["recommendations"])
    assert not data["estimate"]["live"]


@pytest.mark.parametrize("count", [0, 1, 7])
def test_invalid_counts(client, count):
    assert client.post("/api/recommend", json=payload(count)).status_code == 422


@pytest.mark.parametrize(
    "field,value",
    [
        ("origin_station_id", "UNKNOWN"),
        ("id", "1"),
        ("origin_station_id", ""),
    ],
)
def test_invalid_participants(client, field, value):
    body = payload()
    body["participants"][0][field] = value
    assert client.post("/api/recommend", json=body).status_code == 422


def test_invalid_mode(client):
    body = payload()
    body["mode"] = "closest"
    assert client.post("/api/recommend", json=body).status_code == 422
