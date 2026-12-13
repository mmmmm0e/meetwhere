from fastapi.testclient import TestClient

from backend.app.main import create_app


def test_serves_built_frontend_and_api(tmp_path):
    (tmp_path / "index.html").write_text("<html>MeetWhere</html>", encoding="utf-8")
    assets = tmp_path / "assets"
    assets.mkdir()
    (assets / "app.js").write_text("console.log('MeetWhere')", encoding="utf-8")

    with TestClient(create_app(tmp_path)) as client:
        response = client.get("/")
        assert response.status_code == 200
        assert response.headers["content-type"].startswith("text/html")
        assert "MeetWhere" in response.text
        assert client.get("/assets/app.js").status_code == 200
        assert client.get("/api/health").json() == {"status": "ok"}
        assert client.get("/api/does-not-exist").status_code == 404
        assert client.get("/assets/missing.js").status_code == 404


def test_api_runs_without_frontend_build(tmp_path):
    with TestClient(create_app(tmp_path)) as client:
        assert client.get("/api/health").status_code == 200
        assert client.get("/").status_code == 404
