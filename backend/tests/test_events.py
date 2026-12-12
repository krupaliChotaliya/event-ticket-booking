from datetime import UTC, datetime, timedelta

import pytest

from app.models import Event

URL = "/api/events"
NOW = datetime.now(UTC)


def codes(response) -> list[str]:
    return [event["code"] for event in response.json()]


# ---------- create ----------

def test_admin_creates_event(client, admin_headers, event_json):
    """Admin should be able to create an event."""
    response = client.post(URL, json=event_json, headers=admin_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["id"]
    assert body["code"] == "EV1"
    assert body["seats_available"] == 100


def test_user_cannot_create_event(client, user_headers, event_json):
    """Users should not be able to create events."""
    response = client.post(URL, json=event_json, headers=user_headers)

    assert response.status_code == 403


def test_create_event_requires_login(client, event_json):
    """Creating an event should require authentication."""
    assert client.post(URL, json=event_json).status_code == 401


def test_create_rejects_duplicate_code(client, admin_headers, event_json):
    """Creating an event with a duplicate code should be rejected."""
    client.post(URL, json=event_json, headers=admin_headers)

    response = client.post(URL, json=event_json, headers=admin_headers)

    assert response.status_code == 409
    assert response.json()["detail"] == "Event code already exists"


@pytest.mark.parametrize(
    "invalid",
    [
        {"category": "party"},
        {"ticket_price": -1},
        {"seats_available": -1},
        {"starts_at": "2030-01-01T10:00:00"},  # no timezone
    ],
)
def test_create_rejects_invalid_data(client, admin_headers, event_json, invalid):
    """Creating an event with invalid data should be rejected."""
    response = client.post(URL, json={**event_json, **invalid}, headers=admin_headers)

    assert response.status_code == 422


# ---------- list and search ----------

@pytest.fixture
def events(make_event):
    """Fixture to create multiple events for testing."""
    make_event(code="EV1", name="Rock Night", venue="Arena", category="concert",
               ticket_price=500, starts_at=NOW + timedelta(days=5))
    make_event(code="EV2", name="Tech Summit", venue="Convention Hall", category="conference",
               ticket_price=1500, starts_at=NOW + timedelta(days=10))
    make_event(code="EV3", name="Derby", venue="Stadium", category="sports",
               ticket_price=200, starts_at=NOW + timedelta(days=20))


def test_list_shows_upcoming_events_by_date(client, user_headers, make_event):
    """Listing events should show upcoming events sorted by date."""
    make_event(code="LATE", starts_at=NOW + timedelta(days=10))
    make_event(code="SOON", starts_at=NOW + timedelta(days=2))
    make_event(code="PAST", starts_at=NOW - timedelta(days=1))

    response = client.get("/api/events", headers=user_headers)

    assert codes(response) == ["SOON", "LATE"]


def test_list_requires_login(client):
    """Listing events should require authentication."""
    assert client.get("/api/events").status_code == 401


@pytest.mark.parametrize(
    "params, expected",
    [
        ({"name": "rock"}, ["EV1"]),
        ({"venue": "hall"}, ["EV2"]),
        ({"category": "sports"}, ["EV3"]),
        ({"min_price": 1000}, ["EV2"]),
        ({"max_price": 500}, ["EV1", "EV3"]),
        ({"date_from": (NOW + timedelta(days=7)).isoformat(),
          "date_to": (NOW + timedelta(days=15)).isoformat()}, ["EV2"]),
        ({}, ["EV1", "EV2", "EV3"]),
    ],
)
def test_search_filters_events(client, user_headers, events, params, expected):
    """Search should filter events based on the provided parameters."""
    response = client.get("/api/events/search", params=params, headers=user_headers)

    assert codes(response) == expected


# ---------- update and delete ----------

def test_admin_updates_event(client, admin_headers, make_event, event_json):
    """Admin should be able to update an event."""
    event = make_event()

    response = client.put(
        f"/api/events/{event.id}", json={**event_json, "name": "New Name"}, headers=admin_headers
    )

    assert response.status_code == 200
    assert response.json()["name"] == "New Name"


def test_update_rejects_code_of_another_event(client, admin_headers, make_event, event_json):
    """Updating an event with a code that already exists should be rejected."""
    make_event(code="EV2")
    event = make_event(code="EV1")

    response = client.put(f"/api/events/{event.id}", json={**event_json, "code": "EV2"}, headers=admin_headers)

    assert response.status_code == 409


def test_update_missing_event_returns_404(client, admin_headers, event_json):
    """Updating a non-existent event should return a 404."""
    assert client.put("/api/events/999", json=event_json, headers=admin_headers).status_code == 404


def test_user_cannot_update_event(client, user_headers, make_event, event_json):
    """Users should not be able to update an event."""
    event = make_event()

    assert client.put(f"/api/events/{event.id}", json=event_json, headers=user_headers).status_code == 403


def test_admin_deletes_event(client, db, admin_headers, make_event):
    """Admin should be able to delete an event."""
    event = make_event()

    response = client.delete(f"/api/events/{event.id}", headers=admin_headers)

    assert response.status_code == 204
    assert db.get(Event, event.id) is None


def test_delete_missing_event_returns_404(client, admin_headers):
    """Deleting a non-existent event should return a 404."""
    assert client.delete("/api/events/999", headers=admin_headers).status_code == 404


def test_user_cannot_delete_event(client, user_headers, make_event):
    """Users should not be able to delete an event."""
    event = make_event()

    assert client.delete(f"/api/events/{event.id}", headers=user_headers).status_code == 403


# ---------- add seats ----------

def test_admin_adds_seats(client, admin_headers, make_event):
    """Admin should be able to add seats to an event."""
    event = make_event(seats_available=100)

    response = client.post(f"/api/events/{event.id}/add-seats", json={"seats": 50}, headers=admin_headers)

    assert response.status_code == 200
    assert response.json()["seats_available"] == 150


@pytest.mark.parametrize("seats", [0, -5, 1.5, "abc"])
def test_add_seats_rejects_invalid_number(client, admin_headers, make_event, seats):
    """Adding an invalid number of seats should be rejected."""
    event = make_event(seats_available=100)

    response = client.post(f"/api/events/{event.id}/add-seats", json={"seats": seats}, headers=admin_headers)

    assert response.status_code == 422


def test_add_seats_to_missing_event_returns_404(client, admin_headers):
    """Adding seats to a non-existent event should return a 404."""
    assert client.post("/api/events/999/add-seats", json={"seats": 5}, headers=admin_headers).status_code == 404


def test_user_cannot_add_seats(client, user_headers, make_event):
    """Users should not be able to add seats to an event."""
    event = make_event()

    assert client.post(f"/api/events/{event.id}/add-seats", json={"seats": 5}, headers=user_headers).status_code == 403


def test_delete_rejects_event_with_bookings(client, admin_headers, user_headers, make_event):
    """Deleting an event with existing bookings should be rejected."""
    event = make_event()
    client.post(f"/api/events/{event.id}/book", json={"tickets": 1}, headers=user_headers)

    response = client.delete(f"/api/events/{event.id}", headers=admin_headers)

    assert response.status_code == 409
    assert response.json()["detail"] == "Event has bookings"


# ---------- organizers ----------


def test_organizer_creates_an_event_they_own(client, organizer, organizer_headers, event_json):
    response = client.post(URL, json=event_json, headers=organizer_headers)

    assert response.status_code == 201
    assert response.json()["organizer_id"] == organizer.id


def test_organizer_manages_their_own_event(client, organizer, organizer_headers, make_event, event_json):
    event = make_event(organizer_id=organizer.id)

    updated = client.put(f"{URL}/{event.id}", json={**event_json, "name": "Renamed"}, headers=organizer_headers)
    seats = client.post(f"{URL}/{event.id}/add-seats", json={"seats": 5}, headers=organizer_headers)
    deleted = client.delete(f"{URL}/{event.id}", headers=organizer_headers)

    assert (updated.status_code, seats.status_code, deleted.status_code) == (200, 200, 204)


def test_organizer_cannot_manage_another_organizers_event(
    client, organizer, other_organizer_headers, make_event, event_json
):
    event = make_event(organizer_id=organizer.id)
    headers = other_organizer_headers

    updated = client.put(f"{URL}/{event.id}", json=event_json, headers=headers)
    seats = client.post(f"{URL}/{event.id}/add-seats", json={"seats": 5}, headers=headers)
    deleted = client.delete(f"{URL}/{event.id}", headers=headers)

    assert (updated.status_code, seats.status_code, deleted.status_code) == (403, 403, 403)


def test_admin_manages_any_event(client, organizer, admin_headers, make_event, event_json):
    event = make_event(organizer_id=organizer.id)

    response = client.put(f"{URL}/{event.id}", json={**event_json, "name": "Admin edit"}, headers=admin_headers)

    assert response.status_code == 200
