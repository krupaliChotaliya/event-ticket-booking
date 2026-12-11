from sqlalchemy import text


def test_database_connection(db):
    assert db.execute(text("SELECT 1")).scalar() == 1


def test_health_endpoint(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
