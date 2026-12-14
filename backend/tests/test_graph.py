from backend.app.config import DATA_DIR, transfer_minutes
from backend.app.services.data_loader import load_data
from backend.app.services.graph import build_graph


def test_graph_integrity_and_transfer_services():
    stations, paths = load_data(DATA_DIR)
    graph = build_graph(stations, paths, transfer_minutes())
    assert len(graph.stations) == 146
    assert len(graph.nodes) == 178
    assert all(edge.estimated_minutes > 0 for edge in graph.connections)
    assert len(graph.platforms["EW4"]) == 2
    assert len(graph.platforms["CC4"]) == 3
    assert len(graph.platforms["CC33"]) == 4
    assert all(len(graph.adjacency[node]) > 0 for node in graph.nodes)
    visited = set()
    pending = [next(iter(graph.nodes))]
    while pending:
        node = pending.pop()
        if node not in visited:
            visited.add(node)
            pending.extend(other for other, _ in graph.adjacency[node])
    assert visited == set(graph.nodes)
