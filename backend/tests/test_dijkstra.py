from backend.app.algorithms.dijkstra import shortest_paths
from backend.app.config import DATA_DIR
from backend.app.models.schemas import Connection, GraphNode, Station
from backend.app.services.data_loader import load_data
from backend.app.services.graph import Graph, build_graph


def test_multisource_and_branch_transfer():
    graph = build_graph(*load_data(DATA_DIR), 4)
    paths = shortest_paths(graph, "EW4")
    assert all(paths.distances[node] == 0 for node in graph.platforms["EW4"])
    airport = graph.platforms["CG2"][0]
    assert paths.route_to(airport)[1] == 0
    paths = shortest_paths(graph, "EW3")
    route, transfers = paths.route_to(airport)
    assert transfers == 1
    assert route == ["EWL:0:EW3", "EWL:0:EW4", "EWL:1:EW4", "EWL:1:CG1", airport]
    assert paths.distances[airport] == sum(
        round(edge.estimated_minutes * 100)
        for a, b in zip(route, route[1:])
        for neighbor, edge in graph.adjacency[a]
        if neighbor == b
    )


def test_penalty_is_configurable():
    data = load_data(DATA_DIR)
    low = shortest_paths(build_graph(*data, 2), "EW3")
    high = shortest_paths(build_graph(*data, 4), "EW3")
    assert high.distances["EWL:1:CG2"] - low.distances["EWL:1:CG2"] == 200


def test_dijkstra_prefers_cheaper_indirect_route():
    stations = [
        Station(id=c, name=c, latitude=1.3, longitude=103.8, lines=("EWL",), codes=(c,))
        for c in "ABCD"
    ]
    nodes = [GraphNode(id=c, station_id=c, line_id="EWL", service_id="1", code=c) for c in "ABCD"]
    edges = [
        Connection(from_node=a, to_node=b, estimated_minutes=w, connection_type="rail")
        for a, b, w in [("A", "B", 10), ("A", "C", 2), ("C", "B", 3), ("B", "D", 1)]
    ]
    graph = Graph(stations, nodes, edges)
    paths = shortest_paths(graph, "A")
    assert paths.distances["D"] == 600
    assert paths.route_to("D") == (["A", "C", "B", "D"], 0)
