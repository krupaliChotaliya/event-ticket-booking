from datetime import UTC, datetime, timedelta

import pytest
from fastapi.encoders import jsonable_encoder
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core import mailer
from app.core.config import settings
from app.core.security import create_access_token
from app.db.session import get_db
from app.main import app
from app.models import Base, Event, Role, User

engine = create_engine(settings.test_database_url)
TestSession = sessionmaker(bind=engine)


@pytest.fixture(scope="session", autouse=True)
def schema():
    """Create all tables once per test run."""
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def db():
    """A session connected to the test database; tables are emptied afterwards."""
    with TestSession() as session:
        yield session
    with engine.begin() as conn:
        for table in reversed(Base.metadata.sorted_tables):
            conn.execute(table.delete())


@pytest.fixture
def client(db):
    """Calls the API in-process, using the test database."""
    app.dependency_overrides[get_db] = lambda: db
    yield TestClient(app)
    app.dependency_overrides.clear()


USER = {"name": "Asha", "email": "asha@example.com", "password": "secret123"}


@pytest.fixture
def user(client):
    """A registered user (as returned by the API)."""
    return client.post("/api/auth/register", json=USER).json()


def auth_header(user_id: int) -> dict:
    return {"Authorization": f"Bearer {create_access_token(user_id)}"}


@pytest.fixture
def user_headers(user):
    return auth_header(user["id"])


def add_user(db, name: str, email: str, role: str = Role.USER) -> User:
    user = User(name=name, email=email, password_hash="x", role=role, email_verified=True)
    db.add(user)
    db.commit()
    return user


@pytest.fixture
def admin_headers(db):
    return auth_header(add_user(db, "Admin", "admin@example.com", Role.ADMIN).id)


@pytest.fixture
def organizer(db):
    return add_user(db, "Olive", "olive@example.com", Role.ORGANIZER)


@pytest.fixture
def organizer_headers(organizer):
    return auth_header(organizer.id)


@pytest.fixture
def other_organizer_headers(db):
    return auth_header(add_user(db, "Omar", "omar@example.com", Role.ORGANIZER).id)


@pytest.fixture
def other_headers(db):
    """A second, ordinary user."""
    return auth_header(add_user(db, "Ben", "ben@example.com").id)


@pytest.fixture(autouse=True)
def outbox(monkeypatch):
    """Collects every email instead of sending it."""
    sent = []
    monkeypatch.setattr(mailer, "send_email", lambda to, subject, body: sent.append({"to": to, "subject": subject, "body": body}))
    return sent


@pytest.fixture(autouse=True)
def no_email_verification(monkeypatch):
    """Most tests register users and log in straight away; verification tests turn it back on."""
    monkeypatch.setattr(settings, "email_verification_required", False)


def event_fields(**overrides) -> dict:
    """Default event data; starts a week from now."""
    return {
        "code": "EV1",
        "name": "Rock Night",
        "venue": "Arena",
        "category": "concert",
        "starts_at": datetime.now(UTC) + timedelta(days=7),
        "ticket_price": 500,
        "seats_available": 100,
    } | overrides


@pytest.fixture
def make_event(db):
    """Insert an event straight into the database."""

    def make(**overrides) -> Event:
        fields = event_fields(**overrides)
        fields.setdefault("ends_at", fields["starts_at"] + timedelta(hours=3))
        event = Event(**fields)
        db.add(event)
        db.commit()
        return event

    return make


@pytest.fixture
def event_json():
    """Default event data as a JSON-ready request body."""
    return jsonable_encoder(event_fields())
