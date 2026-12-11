from app.core.security import decode_access_token

URL = "/api/auth/login"


def test_login_returns_token_for_user(client, user):
    response = client.post(URL, json={"email": "asha@example.com", "password": "secret123"})

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert decode_access_token(body["access_token"]) == user["id"]


def test_login_email_is_case_insensitive(client, user):
    response = client.post(URL, json={"email": "ASHA@example.com", "password": "secret123"})

    assert response.status_code == 200


def test_login_rejects_wrong_password(client, user):
    response = client.post(URL, json={"email": "asha@example.com", "password": "wrong-password"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_rejects_unknown_email(client):
    response = client.post(URL, json={"email": "nobody@example.com", "password": "secret123"})

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"
