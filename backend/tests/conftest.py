import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.db.session import get_db
from app.main import app
from app.models import Base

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
