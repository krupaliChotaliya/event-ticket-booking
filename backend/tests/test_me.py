URL = "/api/auth/me"


def test_me_returns_logged_in_user(client, user, user_headers):
    response = client.get(URL, headers=user_headers)

    assert response.status_code == 200
    assert response.json() == user


def test_me_requires_token(client):
    assert client.get(URL).status_code == 401


def test_me_rejects_invalid_token(client):
    response = client.get(URL, headers={"Authorization": "Bearer not-a-token"})

    assert response.status_code == 401
