from datetime import UTC, datetime, timedelta

import pytest

from app.core.security import create_access_token
from app.models import User


@pytest.fixture
def other_headers(db):
    """Create a second user and return their auth headers."""
    other = User(name="alias", email="alias@example.com", password_hash="x")
    db.add(other)
    db.commit()
    return {"Authorization": f"Bearer {create_access_token(other.id)}"}


def book(client, event, headers, tickets=2):
    return client.post(f"/api/events/{event.id}/book", json={"tickets": tickets}, headers=headers)


def cancel(client, booking_id, headers):
    return client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)


# ---------- book ----------


def test_book_creates_confirmed_booking_and_reduces_seats(client, db, user_headers, make_event):
    """Booking an event should create a confirmed booking and reduce the number of available seats."""
    event = make_event(ticket_price=500, seats_available=100)

    response = book(client, event, user_headers, tickets=2)

    assert response.status_code == 201
    body = response.json()
    assert body["tickets"] == 2
    assert body["total_price"] == 1000
    assert body["status"] == "confirmed"
    assert body["booked_at"]
    assert body["event"]["seats_available"] == 98


def test_booking_keeps_price_from_booking_time(client, db, user_headers, make_event):
    """The total price of a booking should not change if the event's ticket price changes after the booking."""
    event = make_event(ticket_price=500)
    book(client, event, user_headers, tickets=2)

    event.ticket_price = 900  # price changes after booking
    db.commit()

    bookings = client.get("/api/bookings/me", headers=user_headers).json()
    assert bookings[0]["total_price"] == 1000


def test_book_can_take_the_last_seats(client, db, user_headers, make_event):
    """
    Booking the last available seats should succeed, but the next booking should fail."""
    event = make_event(seats_available=3)

    assert book(client, event, user_headers, tickets=3).status_code == 201
    assert book(client, event, user_headers, tickets=1).status_code == 400


@pytest.mark.parametrize("tickets", [0, -1, 1.5, "abc"])
def test_book_rejects_invalid_ticket_count(client, db, user_headers, make_event, tickets):
    """Booking an event with invalid ticket count should fail."""
    event = make_event(seats_available=100)

    response = book(client, event, user_headers, tickets=tickets)

    assert response.status_code == 422
    db.refresh(event)
    assert event.seats_available == 100


def test_book_rejects_more_tickets_than_seats(client, db, user_headers, make_event):
    """Booking more tickets than available should fail."""
    event = make_event(seats_available=5)

    response = book(client, event, user_headers, tickets=6)

    assert response.status_code == 400
    assert response.json()["detail"] == "Not enough seats available"
    db.refresh(event)
    assert event.seats_available == 5


def test_book_rejects_past_event(client, db, user_headers, make_event):
    """Booking a past event should fail."""
    event = make_event(starts_at=datetime.now(UTC) - timedelta(hours=1))

    response = book(client, event, user_headers)

    assert response.status_code == 400
    assert response.json()["detail"] == "Event has already started"
    db.refresh(event)
    assert event.seats_available == 100


def test_book_missing_event_returns_404(client, user_headers):
    """Booking a non-existent event should return a 404."""
    response = client.post("/api/events/999/book", json={"tickets": 1}, headers=user_headers)

    assert response.status_code == 404


def test_book_requires_login(client, make_event):
    assert client.post(f"/api/events/{make_event().id}/book", json={"tickets": 1}).status_code == 401


# ---------- my bookings ----------


def test_my_bookings_lists_only_own_bookings_with_event(client, user_headers, other_headers, make_event):
    """My bookings should only list bookings for the current user."""
    event = make_event()
    book(client, event, user_headers)
    book(client, event, other_headers)

    response = client.get("/api/bookings/me", headers=user_headers)

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["event"]["code"] == "EV1"


def test_my_bookings_requires_login(client):
    """My bookings endpoint should require authentication."""
    assert client.get("/api/bookings/me").status_code == 401


# ---------- cancel ----------


def test_cancel_marks_booking_cancelled_and_returns_seats(client, db, user_headers, make_event):
    """Cancelling a booking should mark it as cancelled and return the seats to the event."""
    event = make_event(seats_available=100)
    booking_id = book(client, event, user_headers, tickets=2).json()["id"]

    response = cancel(client, booking_id, user_headers)

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    assert response.json()["event"]["seats_available"] == 100


def test_cancel_rejects_other_users_booking(client, db, user_headers, other_headers, make_event):
    event = make_event(seats_available=100)
    booking_id = book(client, event, user_headers, tickets=2).json()["id"]

    response = cancel(client, booking_id, other_headers)

    assert response.status_code == 403
    db.refresh(event)
    assert event.seats_available == 98


def test_cancel_twice_is_rejected_and_seats_returned_once(client, db, user_headers, make_event):
    """Cancelling a booking twice should be rejected, and the seats should only be returned once."""
    event = make_event(seats_available=100)
    booking_id = book(client, event, user_headers, tickets=2).json()["id"]
    cancel(client, booking_id, user_headers)

    response = cancel(client, booking_id, user_headers)

    assert response.status_code == 409
    assert response.json()["detail"] == "Booking is already cancelled"
    db.refresh(event)
    assert event.seats_available == 100


def test_cancel_rejects_started_event(client, db, user_headers, make_event):
    """Cancelling a booking for an event that has already started should be rejected."""
    event = make_event(seats_available=100)
    booking_id = book(client, event, user_headers, tickets=2).json()["id"]
    event.starts_at = datetime.now(UTC) - timedelta(minutes=1)  # event has now started
    db.commit()

    response = cancel(client, booking_id, user_headers)

    assert response.status_code == 400
    assert response.json()["detail"] == "Event has already started"
    db.refresh(event)
    assert event.seats_available == 98


def test_cancel_missing_booking_returns_404(client, user_headers):
    """Cancelling a non-existent booking should return a 404."""
    assert cancel(client, 999, user_headers).status_code == 404
