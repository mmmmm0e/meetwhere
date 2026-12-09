import json
from collections import Counter
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "data"


def test_reviewed_station_snapshot():
    stations = json.loads((DATA / "stations.json").read_text())
    paths = json.loads((DATA / "connections.json").read_text())
    codes = [code for station in stations for code in station["codes"]]
    assert len(stations) == 146
    assert len(codes) == len(set(codes)) == 174
    assert set(codes) == {code for line in paths.values() for path in line for code in path}
    assert {
        line: len({code for path in sequences for code in path})
        for line, sequences in paths.items()
    } == {
        "NSL": 27,
        "EWL": 35,
        "NEL": 17,
        "CCL": 33,
        "DTL": 35,
        "TEL": 27,
    }
    assert not set(codes) & {"TE30", "TE31", "DT36", "DT37", "CC18", "NS6", "NE2", "TE10", "TE21"}
    assert all(1.2 < s["latitude"] < 1.5 and 103.5 < s["longitude"] < 104 for s in stations)
    assert max(Counter(s["name"] for s in stations).values()) == 1


def test_reviewed_topology():
    paths = json.loads((DATA / "connections.json").read_text())
    edges = {
        frozenset((a, b))
        for line in paths.values()
        for path in line
        for a, b in zip(path, path[1:])
    }
    for a, b in [
        ("EW4", "CG1"),
        ("CG1", "CG2"),
        ("CC29", "CC30"),
        ("CC32", "CC33"),
        ("CC33", "CC34"),
        ("CC34", "CC4"),
        ("CC17", "CC19"),
        ("NS5", "NS7"),
        ("NE1", "NE3"),
        ("DT3", "DT4"),
    ]:
        assert frozenset((a, b)) in edges
    for a, b in [("EW5", "CG1"), ("CC32", "CC1"), ("DT13", "DT22")]:
        assert frozenset((a, b)) not in edges
