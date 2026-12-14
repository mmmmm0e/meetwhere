from backend.app.algorithms.dijkstra import ShortestPaths, shortest_paths
from backend.app.models.schemas import Journey, Mode, Participant, Recommendation
from backend.app.services.graph import Graph


def ranking_key(times: list[int], mode: Mode, station_id: str) -> tuple[int, int, int, str]:
    total, maximum = sum(times), max(times)
    spread = maximum - min(times)
    if mode == "fairest":
        return maximum, total, spread, station_id
    if mode == "most_efficient":
        return total, maximum, spread, station_id
    if mode == "balanced":
        # scale by group size to keep ranking comparisons exact
        return total + len(times) * spread, maximum, total, station_id
    raise ValueError("Unknown optimisation mode")


def recommend(graph: Graph, participants: list[Participant], mode: Mode) -> list[Recommendation]:
    if not 2 <= len(participants) <= 6:
        raise ValueError("Provide 2 to 6 participants")
    if len({p.id for p in participants}) != len(participants):
        raise ValueError("Participant IDs must be unique")
    if any(p.origin_station_id not in graph.stations for p in participants):
        raise ValueError("Unknown origin station ID")
    search: dict[str, ShortestPaths] = {
        origin: shortest_paths(graph, origin)
        for origin in {p.origin_station_id for p in participants}
    }
    candidates: list[tuple[tuple[int, int, int, str], Recommendation]] = []
    for station in graph.stations:
        journeys = []
        times = []
        for p in participants:
            paths = search[p.origin_station_id]
            arrivals = [
                (paths.distances[node], node)
                for node in graph.platforms[station]
                if node in paths.distances
            ]
            if not arrivals:
                break
            time, node = min(arrivals)
            route, transfers = paths.route_to(node)
            times.append(time)
            journeys.append(
                Journey(
                    participant_id=p.id,
                    origin_station_id=p.origin_station_id,
                    destination_station_id=station,
                    estimated_minutes=time / 100,
                    transfer_count=transfers,
                    route=route,
                )
            )
        else:
            key = ranking_key(times, mode, station)
            score = key[0] / 100 / (len(times) if mode == "balanced" else 1)
            candidates.append(
                (
                    key,
                    Recommendation(
                        station_id=station,
                        journeys=journeys,
                        average_minutes=round(sum(times) / len(times) / 100, 2),
                        maximum_minutes=max(times) / 100,
                        total_minutes=sum(times) / 100,
                        time_difference=(max(times) - min(times)) / 100,
                        optimisation_score=round(score, 2),
                    ),
                )
            )
    return [rec for _, rec in sorted(candidates, key=lambda item: item[0])[:5]]
