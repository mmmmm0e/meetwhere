from collections import defaultdict
from itertools import combinations
from math import asin, cos, radians, sin, sqrt

from backend.app.models.schemas import Connection, GraphNode, Line, Station


def rail_minutes(a: Station, b: Station) -> float:
    """estimate travel time using haversine distance and a fixed overhead"""
    lat1, lat2 = radians(a.latitude), radians(b.latitude)
    dlat = lat2 - lat1
    dlon = radians(b.longitude - a.longitude)
    h = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    distance = 6371 * 2 * asin(sqrt(min(1, h)))
    return round(max(1, 0.75 + distance * 60 / 35), 2)


class Graph:
    def __init__(
        self, stations: list[Station], nodes: list[GraphNode], connections: list[Connection]
    ) -> None:
        self.stations = {s.id: s for s in stations}
        self.nodes = {n.id: n for n in nodes}
        self.connections = connections
        if len(self.stations) != len(stations) or len(self.nodes) != len(nodes):
            raise ValueError("Duplicate station or graph node")
        self.platforms: dict[str, list[str]] = defaultdict(list)
        self.adjacency: dict[str, list[tuple[str, Connection]]] = {n.id: [] for n in nodes}
        for node in nodes:
            station = self.stations.get(node.station_id)
            if (
                station is None
                or node.line_id not in station.lines
                or node.code not in station.codes
            ):
                raise ValueError(f"Invalid platform {node.id}")
            self.platforms[node.station_id].append(node.id)
        if set(self.platforms) != set(self.stations):
            raise ValueError("Every station must have a platform")
        seen: set[frozenset[str]] = set()
        for edge in connections:
            a, b = self.nodes.get(edge.from_node), self.nodes.get(edge.to_node)
            key = frozenset((edge.from_node, edge.to_node))
            if not a or not b or a == b or key in seen:
                raise ValueError("Invalid or duplicate connection")
            seen.add(key)
            if edge.connection_type == "rail":
                if a.station_id == b.station_id or a.service_id != b.service_id:
                    raise ValueError("Invalid rail connection")
            elif a.station_id != b.station_id:
                raise ValueError("Transfer must stay within the station")
            self.adjacency[a.id].append((b.id, edge))
            self.adjacency[b.id].append((a.id, edge))
        for neighbors in self.adjacency.values():
            neighbors.sort(key=lambda item: item[0])


def build_graph(
    stations: list[Station], paths: dict[Line, list[list[str]]], penalty: float
) -> Graph:
    codes = {code: station for station in stations for code in station.codes}
    if len(codes) != sum(len(s.codes) for s in stations):
        raise ValueError("Duplicate station code")
    nodes: dict[str, GraphNode] = {}
    connections: list[Connection] = []
    used: set[str] = set()
    for line, sequences in paths.items():
        for index, path in enumerate(sequences):
            service_id = f"{line}:{index}"
            if len(path) < 2 or len(set(path[:-1])) != len(path[:-1]):
                raise ValueError("Invalid service path")
            for code in path:
                station = codes[code]
                used.add(code)
                node_id = f"{service_id}:{code}"
                nodes[node_id] = GraphNode(
                    id=node_id,
                    station_id=station.id,
                    line_id=line,
                    code=code,
                    service_id=service_id,
                )
            for a, b in zip(path, path[1:]):
                connections.append(
                    Connection(
                        from_node=f"{service_id}:{a}",
                        to_node=f"{service_id}:{b}",
                        estimated_minutes=rail_minutes(codes[a], codes[b]),
                        connection_type="rail",
                    )
                )
    if used != set(codes):
        raise ValueError("Some station codes are absent from paths")
    platforms: dict[str, list[str]] = defaultdict(list)
    for node in nodes.values():
        platforms[node.station_id].append(node.id)
    for ids in platforms.values():
        for a, b in combinations(sorted(ids), 2):
            connections.append(
                Connection(
                    from_node=a,
                    to_node=b,
                    estimated_minutes=penalty,
                    connection_type="transfer",
                )
            )
    return Graph(stations, list(nodes.values()), connections)
