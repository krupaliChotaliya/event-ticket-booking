from datetime import UTC, datetime

from fastapi import BackgroundTasks
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, ForbiddenError, NotFoundError
from app.models import Booking, BookingStatus, Event, Role, User
from app.schemas.event import EventFilters, EventIn, ManagedEventResponse
from app.services import notifications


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


def _get_managed_event(db: Session, user: User, event_id: int) -> Event:
    """The event, if this user may manage it: admins any event, organizers their own."""
    event = get_event(db, event_id)
    if user.role != Role.ADMIN and event.organizer_id != user.id:
        raise ForbiddenError("You can only manage your own events")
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


def list_managed(db: Session, user: User) -> list[ManagedEventResponse]:
    """Every event the user manages (all events for admins), past ones included, with booking numbers."""
    query = select(Event).order_by(Event.starts_at.desc())
    if user.role != Role.ADMIN:
        query = query.where(Event.organizer_id == user.id)

    confirmed = (
        select(Booking.event_id, func.sum(Booking.tickets), func.sum(Booking.total_price))
        .where(Booking.status == BookingStatus.CONFIRMED)
        .group_by(Booking.event_id)
    )
    totals = {event_id: (int(tickets), float(revenue)) for event_id, tickets, revenue in db.execute(confirmed)}

    managed = []
    for event in db.scalars(query):
        tickets, revenue = totals.get(event.id, (0, 0))
        managed.append(
            ManagedEventResponse.model_validate(event).model_copy(update={"tickets_booked": tickets, "revenue": revenue})
        )
    return managed


def create(db: Session, user: User, data: EventIn) -> Event:
    _ensure_code_free(db, data.code)
    event = Event(**data.model_dump(), organizer_id=user.id)
    db.add(event)
    db.commit()
    return event


def update(db: Session, user: User, event_id: int, data: EventIn, background: BackgroundTasks) -> Event:
    event = _get_managed_event(db, user, event_id)
    if data.code != event.code:
        _ensure_code_free(db, data.code)

    old_venue, old_starts_at = event.venue, event.starts_at
    for field, value in data.model_dump().items():
        setattr(event, field, value)
    db.commit()

    # Tell everyone who booked if the venue or the time changed.
    if event.venue != old_venue or event.starts_at != old_starts_at:
        attendees = db.scalars(
            select(User)
            .join(Booking, Booking.user_id == User.id)
            .where(Booking.event_id == event.id, Booking.status == BookingStatus.CONFIRMED)
            .distinct()
        )
        notifications.send_event_changed(background, list(attendees), event, old_venue, old_starts_at)
    return event


def delete(db: Session, user: User, event_id: int) -> None:
    event = _get_managed_event(db, user, event_id)
    if db.scalar(select(Booking.id).where(Booking.event_id == event_id).limit(1)):
        raise ConflictError("Event has bookings")
    db.delete(event)
    db.commit()


def add_seats(db: Session, user: User, event_id: int, seats: int) -> Event:
    event = _get_managed_event(db, user, event_id)
    event.seats_available = Event.seats_available + seats  # one atomic UPDATE in SQL
    db.commit()
    db.refresh(event)
    return event
