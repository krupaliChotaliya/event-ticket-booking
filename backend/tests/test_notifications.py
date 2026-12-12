from datetime import timedelta

import pytest
from fastapi.encoders import jsonable_encoder


def book(client, event, headers, tickets=2):
    return client.post(f"/api/events/{event.id}/book", json={"tickets": tickets}, headers=headers)


def edit_event(client, event, headers, event_json, **changes):
    """Save the event again with the given changes (everything else stays the same)."""
    body = {**event_json, "starts_at": jsonable_encoder(event.starts_at), **changes}
    return client.put(f"/api/events/{event.id}", json=body, headers=headers)


# ---------- booking emails ----------


def test_booking_confirmation_email(client, user, user_headers, make_event, outbox):
    event = make_event(name="Rock Night", venue="Arena", ticket_price=500)

    book(client, event, user_headers, tickets=2)

    assert len(outbox) == 1
    mail = outbox[0]
    assert mail["to"] == user["email"]
    assert mail["subject"] == "Booking confirmed: Rock Night"
    assert "Arena" in mail["body"] and "INR 1,000.00" in mail["body"]


def test_booking_cancellation_email(client, user, user_headers, make_event, outbox):
    event = make_event(name="Rock Night")
    booking_id = book(client, event, user_headers).json()["id"]
    outbox.clear()

    client.post(f"/api/bookings/{booking_id}/cancel", headers=user_headers)

    assert [m["subject"] for m in outbox] == ["Booking cancelled: Rock Night"]
    assert outbox[0]["to"] == user["email"]


def test_failed_booking_sends_no_email(client, user_headers, make_event, outbox):
    event = make_event(seats_available=1)

    book(client, event, user_headers, tickets=5)

    assert outbox == []


# ---------- event change emails ----------


@pytest.fixture
def booked_event(client, user, user_headers, other_headers, make_event, outbox):
    """An event booked by Asha (confirmed) and by Ben (who then cancelled)."""
    event = make_event(venue="Arena")
    book(client, event, user_headers)
    ben_booking = book(client, event, other_headers).json()["id"]
    client.post(f"/api/bookings/{ben_booking}/cancel", headers=other_headers)
    outbox.clear()
    return event


def test_changing_the_venue_emails_everyone_with_a_confirmed_booking(
    client, user, booked_event, admin_headers, event_json, outbox
):
    response = edit_event(client, booked_event, admin_headers, event_json, venue="Grand Hall")

    assert response.status_code == 200
    assert [m["to"] for m in outbox] == [user["email"]]
    assert "Arena  ->  Grand Hall" in outbox[0]["body"]


def test_changing_the_time_emails_attendees(client, user, booked_event, admin_headers, event_json, outbox):
    later = jsonable_encoder(booked_event.starts_at + timedelta(days=1))

    edit_event(client, booked_event, admin_headers, event_json, starts_at=later)

    assert [m["to"] for m in outbox] == [user["email"]]


def test_other_changes_send_no_email(client, booked_event, admin_headers, event_json, outbox):
    edit_event(client, booked_event, admin_headers, event_json, name="New name", ticket_price=999, venue="Arena")

    assert outbox == []
