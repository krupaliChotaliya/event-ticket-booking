from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, NotFoundError
from app.models import Booking, Event
from app.schemas.event import EventFilters, EventIn


def _upcoming():
    """Events that have not started yet, soonest first."""
    return select(Event).where(Event.starts_at > datetime.now(UTC)).order_by(Event.starts_at)


def _ensure_code_free(db: Session, code: str) -> None:
    if db.scalar(select(Event).where(Event.code == code)):
        raise ConflictError("Event code already exists")


def get_event(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise NotFoundError("Event not found")
    return event


def list_upcoming(db: Session) -> list[Event]:
    return list(db.scalars(_upcoming()))


def search(db: Session, f: EventFilters) -> list[Event]:
    query = _upcoming()
    if f.name:
        query = query.where(Event.name.ilike(f"%{f.name}%"))
    if f.venue:
        query = query.where(Event.venue.ilike(f"%{f.venue}%"))
    if f.category:
        query = query.where(Event.category == f.category)
    if f.date_from:
        query = query.where(Event.starts_at >= f.date_from)
    if f.date_to:
        query = query.where(Event.starts_at <= f.date_to)
    if f.min_price is not None:
        query = query.where(Event.ticket_price >= f.min_price)
    if f.max_price is not None:
        query = query.where(Event.ticket_price <= f.max_price)
    return list(db.scalars(query))


def create(db: Session, data: EventIn) -> Event:
    _ensure_code_free(db, data.code)
    event = Event(**data.model_dump())
    db.add(event)
    db.commit()
    return event


def update(db: Session, event_id: int, data: EventIn) -> Event:
    event = get_event(db, event_id)
    if data.code != event.code:
        _ensure_code_free(db, data.code)
    for field, value in data.model_dump().items():
        setattr(event, field, value)
    db.commit()
    return event


def delete(db: Session, event_id: int) -> None:
    event = get_event(db, event_id)
    if db.scalar(select(Booking.id).where(Booking.event_id == event_id).limit(1)):
        raise ConflictError("Event has bookings")
    db.delete(event)
    db.commit()


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    event = get_event(db, event_id)
    event.seats_available = Event.seats_available + seats  # one atomic UPDATE in SQL
    db.commit()
    db.refresh(event)
    return event
