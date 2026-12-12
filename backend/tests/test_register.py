from sqlalchemy import select

from app.models import User

URL = "/api/auth/register"
NEW_USER = {"name": "Asha", "email": "asha@example.com", "password": "secret123"}


def test_register_returns_created_user(client):
    response = client.post(URL, json=NEW_USER)

    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "Asha"
    assert body["email"] == "asha@example.com"
    assert body["role"] == "user"
    assert "password" not in body
    assert "password_hash" not in body


def test_register_stores_hashed_password(client, db):
    client.post(URL, json=NEW_USER)

    user = db.scalar(select(User).where(User.email == NEW_USER["email"]))
    assert user.password_hash != NEW_USER["password"]


def test_register_rejects_duplicate_email(client):
    client.post(URL, json=NEW_USER)

    response = client.post(URL, json={**NEW_USER, "email": "ASHA@example.com"})

    assert response.status_code == 409
    assert response.json()["detail"] == "Email is already registered"


def test_register_rejects_invalid_email(client):
    response = client.post(URL, json={**NEW_USER, "email": "not-an-email"})

    assert response.status_code == 422


def test_register_rejects_short_password(client):
    response = client.post(URL, json={**NEW_USER, "password": "short"})

    assert response.status_code == 422


def test_register_rejects_blank_name(client):
    response = client.post(URL, json={**NEW_USER, "name": ""})

    assert response.status_code == 422


def test_register_as_organizer(client):
    response = client.post(URL, json={**NEW_USER, "role": "organizer"})

    assert response.status_code == 201
    assert response.json()["role"] == "organizer"


def test_register_cannot_create_an_admin(client):
    response = client.post(URL, json={**NEW_USER, "role": "admin"})

    assert response.status_code == 422
