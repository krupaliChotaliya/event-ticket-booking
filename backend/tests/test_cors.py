def preflight(client, origin):
    return client.options(
        "/api/events", headers={"Origin": origin, "Access-Control-Request-Method": "GET"}
    )


def test_cors_allows_the_frontend_origin(client):
    response = preflight(client, "http://localhost:5173")

    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_rejects_other_origins(client):
    response = preflight(client, "http://evil.example")

    assert "access-control-allow-origin" not in response.headers
