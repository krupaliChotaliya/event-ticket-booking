import secrets
from datetime import UTC, datetime, timedelta

from fastapi import BackgroundTasks
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import AppError, ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models import User
from app.schemas.auth import LoginRequest, RegisterRequest, VerifyEmailRequest
from app.services import notifications
from app.services.notifications import CODE_MINUTES

MAX_CODE_ATTEMPTS = 5
RESEND_COOLDOWN = timedelta(seconds=60)


def register(db: Session, data: RegisterRequest, background: BackgroundTasks) -> User:
    if _find_by_email(db, data.email):
        raise ConflictError("Email is already registered")

    user = User(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role=data.role,
        email_verified=not settings.email_verification_required,
    )
    if not user.email_verified:
        _issue_code(user, background)
    db.add(user)
    db.commit()
    return user


def login(db: Session, data: LoginRequest) -> str:
    """Return an access token; the error never reveals which part was wrong."""
    user = _find_by_email(db, data.email)
    if user is None or not verify_password(data.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password")
    if not user.email_verified:
        raise ForbiddenError("Email not verified")
    return create_access_token(user.id)


def verify_email(db: Session, data: VerifyEmailRequest) -> str:
    """Check the emailed code. On success the user is verified and gets an access token."""
    user = db.scalar(select(User).where(User.email == data.email).with_for_update())  # lock: no parallel guesses
    if user is None or user.email_verified or user.code_hash is None:
        raise AppError("Invalid or expired code")
    if user.code_attempts >= MAX_CODE_ATTEMPTS:
        raise AppError("Too many wrong attempts. Request a new code.")

    if user.code_expires_at < datetime.now(UTC) or not verify_password(data.code, user.code_hash):
        user.code_attempts += 1
        db.commit()
        raise AppError("Invalid or expired code")

    user.email_verified = True
    user.code_hash = user.code_expires_at = None
    db.commit()
    return create_access_token(user.id)


def resend_code(db: Session, email: str, background: BackgroundTasks) -> None:
    """Send a fresh code. Does nothing for unknown or already verified emails (so none are revealed)."""
    user = _find_by_email(db, email)
    if user and not user.email_verified and _cooldown_over(user):
        _issue_code(user, background)
        db.commit()


def _cooldown_over(user: User) -> bool:
    """A code lives CODE_MINUTES, so its send time is its expiry minus that."""
    if user.code_expires_at is None:
        return True
    sent_at = user.code_expires_at - timedelta(minutes=CODE_MINUTES)
    return datetime.now(UTC) - sent_at >= RESEND_COOLDOWN


def _issue_code(user: User, background: BackgroundTasks) -> None:
    code = f"{secrets.randbelow(10**6):06d}"
    user.code_hash = hash_password(code)
    user.code_expires_at = datetime.now(UTC) + timedelta(minutes=CODE_MINUTES)
    user.code_attempts = 0
    notifications.send_verification_code(background, user, code)


def _find_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email))
