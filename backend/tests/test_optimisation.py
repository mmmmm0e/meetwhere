import pytest

from backend.app.config import DATA_DIR
from backend.app.models.schemas import Connection, GraphNode, Participant, Station
from backend.app.services.data_loader import load_data
from backend.app.services.graph import Graph, build_graph
from backend.app.services.optimisation import ranking_key, recommend


def participants(*origins):
    return [Participant(id=str(i), origin_station_id=origin) for i, origin in enumerate(origins)]


@pytest.mark.parametrize("mode", ["fairest", "most_efficient", "balanced"])
def test_real_recommendations(mode):
    graph = build_graph(*load_data(DATA_DIR), 4)
    result = recommend(graph, participants("EW1", "NS5", "NE18"), mode)
    assert len(result) == len({r.station_id for r in result}) == 5
    keys = []
    for rec in result:
        times = [round(j.estimated_minutes * 100) for j in rec.journeys]
        assert rec.total_minutes == sum(times) / 100
        assert rec.maximum_minutes == max(times) / 100
        assert rec.time_difference == (max(times) - min(times)) / 100
        keys.append(ranking_key(times, mode, rec.station_id))
        for journey in rec.journeys:
            assert graph.nodes[journey.route[0]].station_id == journey.origin_station_id
            assert graph.nodes[journey.route[-1]].station_id == rec.station_id
    assert keys == sorted(keys)
    assert result == recommend(graph, participants("EW1", "NS5", "NE18"), mode)


def test_strategy_keys_and_ties():
    assert ranking_key([100, 900], "fairest", "A") == (900, 1000, 800, "A")
    assert ranking_key([100, 900], "most_efficient", "A") == (1000, 900, 800, "A")
    assert ranking_key([100, 900], "balanced", "A") == (2600, 900, 1000, "A")
    assert ranking_key([400, 400], "balanced", "A") < ranking_key([400, 400], "balanced", "B")


def test_duplicate_origins():
    graph = build_graph(*load_data(DATA_DIR), 4)
    result = recommend(graph, participants("EW1", "EW1"), "fairest")
    assert result[0].station_id == "EW1"
    assert result[0].total_minutes == 0
    assert len(result[0].journeys) == 2


def test_disconnected_and_no_feasible_destination():
    stations = [
        Station(id=c, name=c, latitude=1.3, longitude=103.8, lines=("EWL",), codes=(c,))
        for c in "ABC"
    ]
    nodes = [GraphNode(id=c, station_id=c, line_id="EWL", service_id="1", code=c) for c in "ABC"]
    graph = Graph(
        stations,
        nodes,
        [Connection(from_node="A", to_node="B", estimated_minutes=2, connection_type="rail")],
    )
    assert recommend(graph, participants("A", "C"), "balanced") == []
    assert {r.station_id for r in recommend(graph, participants("A", "B"), "balanced")} == {
        "A",
        "B",
    }
