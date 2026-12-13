import json

from backend.app.lambda_handler import create_handler
from backend.app.main import create_app
from scripts.smoke_lambda import body, function_event


def test_lambda_function_url(tmp_path):
    (tmp_path / "index.html").write_text("<html>MeetWhere</html>", encoding="utf-8")
    assets = tmp_path / "assets"
    assets.mkdir()
    (assets / "app.js").write_text("console.log('MeetWhere')", encoding="utf-8")
    handler = create_handler(create_app(tmp_path))
    response = handler(function_event("/"), {})
    assert response["statusCode"] == 200
    assert b"MeetWhere" in body(response)
    assert b"console.log" in body(handler(function_event("/assets/app.js"), {}))
    assert json.loads(body(handler(function_event("/api/health"), {}))) == {"status": "ok"}
    assert handler(function_event("/api/missing"), {})["statusCode"] == 404
    participants = [
        {"id": "1", "origin_station_id": "EW1"},
        {"id": "2", "origin_station_id": "NE18"},
    ]
    for mode in ("fairest", "most_efficient", "balanced"):
        response = handler(
            function_event("/api/recommend", "POST", {"participants": participants, "mode": mode}),
            {},
        )
        assert response["statusCode"] == 200
        assert len(json.loads(body(response))["recommendations"]) == 5
    assert (
        handler(function_event("/api/recommend", "POST", {"participants": participants[:1]}), {})[
            "statusCode"
        ]
        == 422
    )
