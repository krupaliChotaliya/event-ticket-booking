from app.core.config import settings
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
