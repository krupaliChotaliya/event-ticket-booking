import re
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select

from app.core.config import settings
from app.models import User

NEW_USER = {"name": "Asha", "email": "asha@example.com", "password": "secret123"}
VERIFY = "/api/auth/verify-email"


@pytest.fixture(autouse=True)
def verification_on(monkeypatch):
    monkeypatch.setattr(settings, "email_verification_required", True)


def register(client):
    return client.post("/api/auth/register", json=NEW_USER)


def last_code(outbox) -> str:
    return re.search(r"\b(\d{6})\b", outbox[-1]["body"]).group(1)


def verify(client, code):
    return client.post(VERIFY, json={"email": NEW_USER["email"], "code": code})


def wrong_code(code) -> str:
    return f"{(int(code) + 1) % 10**6:06d}"


def test_register_emails_a_code_and_leaves_user_unverified(client, outbox):
    response = register(client)

    assert response.json()["email_verified"] is False
    assert outbox[0]["to"] == NEW_USER["email"]
    assert re.search(r"\b\d{6}\b", outbox[0]["body"])


def test_login_is_blocked_until_the_email_is_verified(client):
    register(client)

    response = client.post("/api/auth/login", json=NEW_USER)

    assert response.status_code == 403
    assert response.json()["detail"] == "Email not verified"


def test_correct_code_verifies_the_email_and_logs_in(client, outbox):
    register(client)

    response = verify(client, last_code(outbox))

    assert response.status_code == 200
    assert response.json()["access_token"]
    assert client.post("/api/auth/login", json=NEW_USER).status_code == 200


def test_wrong_code_is_rejected(client, outbox):
    register(client)

    response = verify(client, wrong_code(last_code(outbox)))

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid or expired code"
    assert client.post("/api/auth/login", json=NEW_USER).status_code == 403


def test_expired_code_is_rejected(client, db, outbox):
    register(client)
    user = db.scalar(select(User).where(User.email == NEW_USER["email"]))
    user.code_expires_at = datetime.now(UTC) - timedelta(minutes=1)
    db.commit()

    assert verify(client, last_code(outbox)).status_code == 400


def test_code_is_locked_after_too_many_wrong_attempts(client, outbox):
    register(client)
    code = last_code(outbox)
    for _ in range(5):
        verify(client, wrong_code(code))

    response = verify(client, code)

    assert response.status_code == 400
    assert response.json()["detail"] == "Too many wrong attempts. Request a new code."


def test_resend_sends_a_fresh_working_code(client, db, outbox):
    register(client)
    db.scalar(select(User).where(User.email == NEW_USER["email"])).code_expires_at -= timedelta(minutes=2)
    db.commit()

    client.post("/api/auth/resend-code", json={"email": NEW_USER["email"]})

    assert len(outbox) == 2
    assert verify(client, last_code(outbox)).status_code == 200


def test_resend_does_not_reveal_unknown_emails(client, outbox):
    response = client.post("/api/auth/resend-code", json={"email": "nobody@example.com"})

    assert response.status_code == 200
    assert outbox == []


def test_registration_skips_verification_when_turned_off(client, outbox, monkeypatch):
    monkeypatch.setattr(settings, "email_verification_required", False)

    response = register(client)

    assert response.json()["email_verified"] is True
    assert outbox == []


# ---------- hardening ----------

def resend(client):
    return client.post("/api/auth/resend-code", json={"email": NEW_USER["email"]})


def test_resend_is_throttled_right_after_a_code_was_sent(client, outbox):
    register(client)

    response = resend(client)

    assert response.status_code == 200
    assert len(outbox) == 1


def test_resend_works_again_after_the_cooldown(client, db, outbox):
    register(client)
    user = db.scalar(select(User).where(User.email == NEW_USER["email"]))
    user.code_expires_at -= timedelta(minutes=2)
    db.commit()

    resend(client)

    assert len(outbox) == 2


def test_a_code_cannot_be_used_twice(client, outbox):
    register(client)
    code = last_code(outbox)
    verify(client, code)

    assert verify(client, code).status_code == 400


def test_verifying_an_unknown_email_gives_the_same_error(client):
    response = client.post(VERIFY, json={"email": "nobody@example.com", "code": "123456"})

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid or expired code"


@pytest.mark.parametrize("code", ["12345", "1234567", "abcdef", "12 456"])
def test_malformed_codes_are_rejected(client, code):
    register(client)

    assert verify(client, code).status_code == 422
