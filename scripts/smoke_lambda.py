"""check the packaged lambda handler through the local runtime emulator"""

import argparse
import base64
import json
import re
import time
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen
from zipfile import ZipFile


def function_event(path, method="GET", payload=None):
    return {
        "version": "2.0",
        "routeKey": "$default",
        "rawPath": path,
        "rawQueryString": "",
        "headers": {
            "host": "example.lambda-url.ap-southeast-1.on.aws",
            "content-type": "application/json",
        },
        "requestContext": {
            "accountId": "anonymous",
            "domainName": "example.lambda-url.ap-southeast-1.on.aws",
            "requestId": "local-test",
            "routeKey": "$default",
            "stage": "$default",
            "http": {
                "method": method,
                "path": path,
                "protocol": "HTTP/1.1",
                "sourceIp": "127.0.0.1",
                "userAgent": "test",
            },
        },
        "body": json.dumps(payload) if payload is not None else None,
        "isBase64Encoded": False,
    }


def body(response):
    return (
        base64.b64decode(response["body"])
        if response["isBase64Encoded"]
        else response["body"].encode()
    )


def check(endpoint: str, archive: str) -> None:
    with ZipFile(archive) as package:
        names = set(package.namelist())
        assert "backend/app/lambda_handler.py" in names
        assert "frontend/dist/index.html" in names
        assert "data/stations.json" in names
        assert any(name.startswith("pydantic_core/") and name.endswith(".so") for name in names)
        assert sum(entry.file_size for entry in package.infolist()) < 250 * 1024 * 1024
    assert Path(archive).stat().st_size < 50 * 1024 * 1024

    def invoke(path, method="GET", payload=None):
        request = Request(
            endpoint,
            data=json.dumps(function_event(path, method, payload)).encode(),
            headers={"Content-Type": "application/json"},
        )
        with urlopen(request, timeout=20) as response:
            result = json.load(response)
        assert "statusCode" in result, result
        return result

    deadline = time.monotonic() + 60
    while True:
        try:
            assert invoke("/api/health")["statusCode"] == 200
            break
        except (URLError, ConnectionError, TimeoutError):
            if time.monotonic() >= deadline:
                raise
            time.sleep(2)

    root = invoke("/")
    assert root["statusCode"] == 200
    html = body(root).decode()
    assert "MeetWhere" in html
    assets = re.findall(r'(?:src|href)="(/assets/[^"]+)"', html)
    assert any(asset.endswith(".js") for asset in assets)
    assert any(asset.endswith(".css") for asset in assets)
    for asset in assets:
        result = invoke(asset)
        assert result["statusCode"] == 200
        assert body(result)
    assert len(json.loads(body(invoke("/api/stations")))) == 146
    assert len(json.loads(body(invoke("/api/network")))["nodes"]) == 178

    participants = [
        {"id": "1", "origin_station_id": "EW1"},
        {"id": "2", "origin_station_id": "NE18"},
    ]
    for mode in ("fairest", "most_efficient", "balanced"):
        result = invoke("/api/recommend", "POST", {"participants": participants, "mode": mode})
        assert result["statusCode"] == 200
        assert len(json.loads(body(result))["recommendations"]) == 5
    assert invoke("/api/recommend", "POST", {"participants": participants[:1]})["statusCode"] == 422
    assert invoke("/api/missing")["statusCode"] == 404
    print("lambda package smoke test passed: zip, frontend assets, network and recommendations")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--endpoint", default="http://127.0.0.1:19000/2015-03-31/functions/function/invocations"
    )
    parser.add_argument("--archive", default="dist/meetwhere.zip")
    args = parser.parse_args()
    check(args.endpoint, args.archive)
