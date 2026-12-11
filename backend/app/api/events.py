from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status

from app.api.deps import DbSession, get_current_user, require_admin
from app.schemas.event import AddSeats, EventFilters, EventIn, EventResponse
from app.services import event as event_service

# Every event route needs a logged-in user; write routes also need an admin.
router = APIRouter(prefix="/events", tags=["events"], dependencies=[Depends(get_current_user)])
admin_only = [Depends(require_admin)]


@router.get("", response_model=list[EventResponse])
def list_events(db: DbSession):
    return event_service.list_upcoming(db)


@router.get("/search", response_model=list[EventResponse])
def search_events(filters: Annotated[EventFilters, Query()], db: DbSession):
    return event_service.search(db, filters)


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED, dependencies=admin_only)
def create_event(data: EventIn, db: DbSession):
    return event_service.create(db, data)


@router.put("/{event_id}", response_model=EventResponse, dependencies=admin_only)
def update_event(event_id: int, data: EventIn, db: DbSession):
    return event_service.update(db, event_id, data)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=admin_only)
def delete_event(event_id: int, db: DbSession):
    event_service.delete(db, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventResponse, dependencies=admin_only)
def add_seats(event_id: int, data: AddSeats, db: DbSession):
    return event_service.add_seats(db, event_id, data.seats)
