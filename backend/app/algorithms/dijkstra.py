from dataclasses import dataclass
from heapq import heappop, heappush

from backend.app.services.graph import Graph


@dataclass
class ShortestPaths:
    # use hundredths of a minute to avoid floating-point ties
    distances: dict[str, int]
    previous: dict[str, tuple[str, bool]]

    def route_to(self, node: str) -> tuple[list[str], int]:
        route = [node]
        transfers = 0
        while node in self.previous:
            node, transfer = self.previous[node]
            route.append(node)
            transfers += int(transfer)
        return list(reversed(route)), transfers


def shortest_paths(graph: Graph, origin: str) -> ShortestPaths:
    starts = graph.platforms[origin]
    distances = {node: 0 for node in starts}
    previous: dict[str, tuple[str, bool]] = {}
    queue = [(0, node) for node in sorted(starts)]
    while queue:
        distance, node = heappop(queue)
        if distance != distances[node]:
            continue
        for neighbor, edge in graph.adjacency[node]:
            candidate = distance + round(edge.estimated_minutes * 100)
            if neighbor not in distances or candidate < distances[neighbor]:
                distances[neighbor] = candidate
                previous[neighbor] = (node, edge.connection_type == "transfer")
                heappush(queue, (candidate, neighbor))
    return ShortestPaths(distances, previous)
