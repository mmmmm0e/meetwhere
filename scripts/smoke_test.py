"""check the built app over http without additional dependencies"""

import argparse
import json
import re
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def fetch(base_url: str, path: str, payload: dict | None = None) -> tuple[int, str, bytes]:
    data = json.dumps(payload).encode() if payload is not None else None
    request = Request(base_url + path, data=data, headers={"Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=10) as response:
            return response.status, response.headers.get_content_type(), response.read()
    except HTTPError as error:
        return error.code, error.headers.get_content_type(), error.read()


def check(base_url: str) -> None:
    deadline = time.monotonic() + 60
    while True:
        try:
            if fetch(base_url, "/api/health")[0] == 200:
                break
        except (URLError, TimeoutError, ConnectionError):
            pass
        if time.monotonic() >= deadline:
            raise RuntimeError("application did not become healthy")
        time.sleep(2)

    status, content_type, body = fetch(base_url, "/")
    assert status == 200 and content_type == "text/html" and b"MeetWhere" in body
    assets = re.findall(r'(?:src|href)="(/assets/[^"]+)"', body.decode())
    assert any(asset.endswith(".js") for asset in assets)
    assert any(asset.endswith(".css") for asset in assets)
    for asset in assets:
        assert fetch(base_url, asset)[0] == 200, asset

    status, _, body = fetch(base_url, "/api/stations")
    assert status == 200
    stations = json.loads(body)
    assert len(stations) == 146
    station_ids = {station["id"] for station in stations}

    status, _, body = fetch(base_url, "/api/network")
    assert status == 200
    network = json.loads(body)
    assert len(network["nodes"]) == 178

    participants = [
        {"id": "1", "origin_station_id": "EW1"},
        {"id": "2", "origin_station_id": "NE18"},
    ]
    for mode in ("fairest", "most_efficient", "balanced"):
        status, _, body = fetch(
            base_url, "/api/recommend", {"participants": participants, "mode": mode}
        )
        assert status == 200
        result = json.loads(body)
        assert result["mode"] == mode
        assert result["estimate"]["live"] is False
        assert len(result["recommendations"]) == 5
        assert all(
            rec["station_id"] in station_ids and len(rec["journeys"]) == 2
            for rec in result["recommendations"]
        )
    assert fetch(base_url, "/api/recommend", {"participants": participants[:1]})[0] == 422
    assert fetch(base_url, "/api/missing")[0] == 404
    print("smoke test passed: frontend, assets, health, network, all strategies and validation")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:8000")
    args = parser.parse_args()
    check(args.base_url.rstrip("/"))
