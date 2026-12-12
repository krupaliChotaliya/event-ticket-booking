"""The emails the app sends. Each one is queued as a background task, so requests stay fast."""

from datetime import datetime

from fastapi import BackgroundTasks

from app.core import mailer
from app.models import Booking, Event, User

CODE_MINUTES = 10


def _when(moment: datetime) -> str:
    return moment.astimezone().strftime("%a, %d %b %Y, %I:%M %p %Z")


def send_verification_code(background: BackgroundTasks, user: User, code: str) -> None:
    body = f"Hi {user.name},\n\nYour EventHub verification code is {code}.\nIt expires in {CODE_MINUTES} minutes.\n"
    background.add_task(mailer.send_email, user.email, "Your EventHub verification code", body)


def send_booking_email(background: BackgroundTasks, user: User, booking: Booking, status: str) -> None:
    """status is "confirmed" or "cancelled"."""
    event = booking.event
    body = (
        f"Hi {user.name},\n\nYour booking is {status}.\n\n"
        f"Event:   {event.name}\nVenue:   {event.venue}\nWhen:    {_when(event.starts_at)}\n"
        f"Tickets: {booking.tickets}\nTotal:   INR {booking.total_price:,.2f}\n"
    )
    background.add_task(mailer.send_email, user.email, f"Booking {status}: {event.name}", body)


def send_event_changed(
    background: BackgroundTasks, users: list[User], event: Event, old_venue: str, old_starts_at: datetime
) -> None:
    for user in users:
        body = (
            f"Hi {user.name},\n\nThe details of an event you booked have changed.\n\n"
            f"Event: {event.name}\n"
            f"Venue: {old_venue}  ->  {event.venue}\n"
            f"When:  {_when(old_starts_at)}  ->  {_when(event.starts_at)}\n"
        )
        background.add_task(mailer.send_email, user.email, f"Event updated: {event.name}", body)
