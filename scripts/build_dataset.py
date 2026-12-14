"""generate station data from the source csv"""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

# operational station order, including gaps and branches
PATHS = {
    "NSL": [
        "NS1 NS2 NS3 NS4 NS5 NS7 NS8 NS9 NS10 NS11 NS12 NS13 NS14 NS15 NS16 NS17 NS18 NS19 NS20 NS21 NS22 NS23 NS24 NS25 NS26 NS27 NS28"
    ],
    "EWL": [
        "EW1 EW2 EW3 EW4 EW5 EW6 EW7 EW8 EW9 EW10 EW11 EW12 EW13 EW14 EW15 EW16 EW17 EW18 EW19 EW20 EW21 EW22 EW23 EW24 EW25 EW26 EW27 EW28 EW29 EW30 EW31 EW32 EW33",
        "EW4 CG1 CG2",
    ],
    "NEL": ["NE1 NE3 NE4 NE5 NE6 NE7 NE8 NE9 NE10 NE11 NE12 NE13 NE14 NE15 NE16 NE17 NE18"],
    "CCL": [
        "CC1 CC2 CC3 CC4 CC34 CC33",
        "CC4 CC5 CC6 CC7 CC8 CC9 CC10 CC11 CC12 CC13 CC14 CC15 CC16 CC17 CC19 CC20 CC21 CC22 CC23 CC24 CC25 CC26 CC27 CC28 CC29 CC30 CC31 CC32 CC33 CC34 CC4",
    ],
    "DTL": [
        "DT1 DT2 DT3 DT4 DT5 DT6 DT7 DT8 DT9 DT10 DT11 DT12 DT13 DT14 DT15 DT16 DT17 DT18 DT19 DT20 DT21 DT22 DT23 DT24 DT25 DT26 DT27 DT28 DT29 DT30 DT31 DT32 DT33 DT34 DT35"
    ],
    "TEL": [
        "TE1 TE2 TE3 TE4 TE5 TE6 TE7 TE8 TE9 TE11 TE12 TE13 TE14 TE15 TE16 TE17 TE18 TE19 TE20 TE22 TE23 TE24 TE25 TE26 TE27 TE28 TE29"
    ],
}
# interchange groups, including tap-out transfers
INTERCHANGES = [
    "NS1 EW24",
    "NS9 TE2",
    "NS17 CC15",
    "NS21 DT11",
    "NS22 TE14",
    "NS24 NE6 CC1",
    "NS25 EW13",
    "NS26 EW14",
    "NS27 TE20 CC33",
    "EW2 DT32",
    "EW8 CC9",
    "EW12 DT14",
    "EW16 NE3 TE17",
    "EW21 CC22",
    "CG1 DT35",
    "NE1 CC29",
    "NE4 DT19",
    "NE7 DT12",
    "NE12 CC13",
    "CC4 DT15",
    "CC10 DT26",
    "CC17 TE9",
    "CC19 DT9",
    "CC34 DT16",
    "DT10 TE11",
]
ALIASES = {"CC33": "CE2", "CC34": "CE1"}


def build():
    with (DATA / "source_stations.csv").open(newline="", encoding="utf-8-sig") as f:
        source = {row["station_code"]: row for row in csv.DictReader(f)}
    paths = {line: [p.split() for p in sequences] for line, sequences in PATHS.items()}
    code_lines = {
        code: line for line, sequences in paths.items() for path in sequences for code in path
    }
    groups = [group.split() for group in INTERCHANGES]
    grouped = {code for group in groups for code in group}
    groups.extend([code] for code in sorted(code_lines.keys() - grouped))
    assert len([c for group in groups for c in group]) == len(code_lines)
    stations = []
    for group in groups:
        rows = [source[ALIASES.get(code, code)] for code in group]
        assert len({row["station_name"] for row in rows}) == 1, group
        assert all(row["source"] == "ura" for row in rows)
        stations.append(
            {
                "id": min(group),
                "name": rows[0]["station_name"],
                "latitude": round(sum(float(row["lat"]) for row in rows) / len(rows), 7),
                "longitude": round(sum(float(row["lon"]) for row in rows) / len(rows), 7),
                "lines": sorted({code_lines[code] for code in group}),
                "codes": sorted(group),
            }
        )
    stations.sort(key=lambda entry: entry["id"])
    for name, payload in [("stations.json", stations), ("connections.json", paths)]:
        (DATA / name).write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"{len(stations)} stations, {len(code_lines)} station codes")


if __name__ == "__main__":
    build()
