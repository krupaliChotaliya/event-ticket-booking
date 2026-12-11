import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.main import app

engine = create_engine(settings.test_database_url)
TestSession = sessionmaker(bind=engine)


@pytest.fixture
def db():
    """A session connected to the test database."""
    with TestSession() as session:
        yield session


@pytest.fixture
def client():
    """Calls the API in-process, without starting a server."""
    return TestClient(app)
