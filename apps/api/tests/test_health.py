from fastapi.testclient import TestClient
from pydantic import SecretStr

from fieldops_api.config import Settings
from fieldops_api.main import create_app


def test_live(client: TestClient) -> None:
    response = client.get("/health/live")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_ready_when_the_database_answers(client: TestClient) -> None:
    response = client.get("/health/ready")
    assert response.status_code == 200
    assert response.json() == {"status": "ready", "database": "up"}
    assert response.headers["cache-control"] == "no-store"


def test_not_ready_when_the_database_is_unreachable() -> None:
    # Port 1 refuses connections.
    url = SecretStr("postgresql://someone:hunter2@127.0.0.1:1/nowhere")
    with TestClient(create_app(Settings(environment="test", database_url=url))) as client:
        assert client.get("/health/live").status_code == 200
        response = client.get("/health/ready")
    assert response.status_code == 503
    assert response.json() == {"status": "unavailable", "database": "down"}
