from datetime import UTC, datetime, timedelta

import pytest

from app.models import Booking

URL = "/api/events/managed"
NOW = datetime.now(UTC)


def add_booking(db, user_id, event, tickets, status="confirmed"):
    db.add(Booking(user_id=user_id, event_id=event.id, tickets=tickets,
                   total_price=event.ticket_price * tickets, booked_at=NOW, status=status))
    db.commit()


def test_managed_events_show_tickets_booked_seats_left_and_revenue(client, db, user, organizer, organizer_headers, make_event):
    event = make_event(organizer_id=organizer.id, ticket_price=500, seats_available=70)
    add_booking(db, user["id"], event, tickets=20)
    add_booking(db, user["id"], event, tickets=10, status="cancelled")  # not counted

    stats = client.get(URL, headers=organizer_headers).json()[0]

    assert stats["tickets_booked"] == 20
    assert stats["seats_available"] == 70
    assert stats["revenue"] == 10000


@pytest.mark.parametrize(
    "starts, ends, expected",
    [
        (timedelta(days=2), timedelta(days=2, hours=3), "upcoming"),
        (-timedelta(hours=1), timedelta(hours=2), "ongoing"),
        (-timedelta(days=2), -timedelta(days=2) + timedelta(hours=3), "completed"),
    ],
)
def test_event_status_follows_its_start_and_end(client, organizer, organizer_headers, make_event, starts, ends, expected):
    make_event(organizer_id=organizer.id, starts_at=NOW + starts, ends_at=NOW + ends)

    assert client.get(URL, headers=organizer_headers).json()[0]["status"] == expected


def test_organizer_sees_only_their_events_including_completed(client, organizer, organizer_headers, make_event):
    make_event(code="MINE", organizer_id=organizer.id, starts_at=NOW - timedelta(days=5))
    make_event(code="THEIRS", organizer_id=None)

    codes = [e["code"] for e in client.get(URL, headers=organizer_headers).json()]

    assert codes == ["MINE"]


def test_admin_sees_all_events(client, organizer, admin_headers, make_event):
    make_event(code="A", organizer_id=organizer.id)
    make_event(code="B", organizer_id=None)

    assert len(client.get(URL, headers=admin_headers).json()) == 2


def test_user_cannot_view_managed_events(client, user_headers):
    assert client.get(URL, headers=user_headers).status_code == 403


def test_event_end_defaults_to_three_hours_after_start(client, admin_headers, event_json):
    event = client.post("/api/events", json=event_json, headers=admin_headers).json()

    duration = datetime.fromisoformat(event["ends_at"]) - datetime.fromisoformat(event["starts_at"])

    assert duration == timedelta(hours=3)


def test_event_must_end_after_it_starts(client, admin_headers, event_json):
    event_json["ends_at"] = (NOW - timedelta(days=1)).isoformat()

    assert client.post("/api/events", json=event_json, headers=admin_headers).status_code == 422
