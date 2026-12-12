from app.core.config import Settings, settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_password_is_hashed_and_verifiable():
    password_hash = hash_password("secret123")

    assert password_hash != "secret123"
    assert verify_password("secret123", password_hash)
    assert not verify_password("wrong-password", password_hash)


def test_access_token_contains_user_id():
    token = create_access_token(user_id=42)

    assert decode_access_token(token) == 42


def test_invalid_token_is_rejected():
    assert decode_access_token("not-a-token") is None


def test_expired_token_is_rejected(monkeypatch):
    monkeypatch.setattr(settings, "access_token_expire_minutes", -1)
    token = create_access_token(user_id=42)

    assert decode_access_token(token) is None


# ---------- hardening ----------

import jwt
import pytest
from pydantic import ValidationError

from app.core.mailer import send_email
from app.core import mailer


def test_weak_jwt_secret_is_refused():
    with pytest.raises(ValidationError):
        Settings(database_url="postgresql://x", jwt_secret_key="short")


def test_token_signed_with_another_secret_is_rejected(client, user):
    forged = jwt.encode({"sub": str(user["id"])}, "x" * 40, algorithm="HS256")

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged}"})

    assert response.status_code == 401


def test_token_for_a_deleted_user_is_rejected(client):
    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {create_access_token(999999)}"})

    assert response.status_code == 401


def test_responses_carry_security_headers(client):
    headers = client.get("/api/health").headers

    assert headers["x-content-type-options"] == "nosniff"
    assert headers["x-frame-options"] == "DENY"
    assert headers["referrer-policy"] == "no-referrer"


def test_a_failing_mail_server_does_not_break_the_request(monkeypatch):
    def broken(*args):
        raise OSError("smtp down")

    monkeypatch.setattr(mailer, "deliver", broken)

    send_email("a@example.com", "Hi", "Body")  # must not raise
