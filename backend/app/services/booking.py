from datetime import UTC, datetime

from fastapi import BackgroundTasks
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.errors import AppError, ConflictError, ForbiddenError, NotFoundError
from app.models import Booking, BookingStatus, Event, User
from app.services import notifications
from app.services.event import get_event


def book(db: Session, user: User, event_id: int, tickets: int, background: BackgroundTasks) -> Booking:
    event = get_event(db, event_id)
    now = datetime.now(UTC)
    if event.starts_at <= now:
        raise AppError("Event has already started")

    # Take the seats only if enough are left. Doing it in one UPDATE
    # stops two people booking the same last seats at the same time.
    taken = db.execute(
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= tickets)
        .values(seats_available=Event.seats_available - tickets)
    )
    if taken.rowcount == 0:
        raise AppError("Not enough seats available")

    booking = Booking(
        user_id=user.id,
        event_id=event_id,
        tickets=tickets,
        total_price=event.ticket_price * tickets,
        booked_at=now,
    )
    db.add(booking)
    db.commit()
    notifications.send_booking_email(background, user, booking, BookingStatus.CONFIRMED)
    return booking


def list_for_user(db: Session, user: User) -> list[Booking]:
    query = select(Booking).where(Booking.user_id == user.id).order_by(Booking.booked_at.desc())
    return list(db.scalars(query))


def cancel(db: Session, user: User, booking_id: int, background: BackgroundTasks) -> Booking:
    booking = db.get(Booking, booking_id, with_for_update={"of": Booking})  # lock row: no double cancel
    if booking is None:
        raise NotFoundError("Booking not found")
    if booking.user_id != user.id:
        raise ForbiddenError("You can only cancel your own bookings")
    if booking.status == BookingStatus.CANCELLED:
        raise ConflictError("Booking is already cancelled")
    if booking.event.starts_at <= datetime.now(UTC):
        raise AppError("Event has already started")

    booking.status = BookingStatus.CANCELLED
    booking.event.seats_available = Event.seats_available + booking.tickets
    db.commit()
    db.refresh(booking.event)
    notifications.send_booking_email(background, user, booking, BookingStatus.CANCELLED)
    return booking
