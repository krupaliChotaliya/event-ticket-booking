from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.core.errors import ConflictError, register_exception_handlers


def client_raising(error: Exception) -> TestClient:
    """A tiny app whose only route raises the given error."""
    app = FastAPI()
    register_exception_handlers(app)

    @app.get("/fail")
    def fail():
        raise error

    return TestClient(app, raise_server_exceptions=False)


def test_app_error_returns_its_status_and_detail():
    response = client_raising(ConflictError("Already exists")).get("/fail")

    assert response.status_code == 409
    assert response.json() == {"detail": "Already exists"}


def test_unexpected_error_returns_generic_500():
    response = client_raising(RuntimeError("secret internals")).get("/fail")

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal server error"}
