from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, Query, Response, status

from app.api.deps import CurrentUser, DbSession, get_current_user, require_organizer
from app.schemas.event import AddSeats, EventFilters, EventIn, EventResponse, ManagedEventResponse
from app.services import event as event_service

# Every event route needs a logged-in user; write routes also need an organizer or admin.
router = APIRouter(prefix="/events", tags=["events"], dependencies=[Depends(get_current_user)])
organizers_only = [Depends(require_organizer)]


@router.get("", response_model=list[EventResponse])
def list_events(db: DbSession):
    return event_service.list_upcoming(db)


@router.get("/search", response_model=list[EventResponse])
def search_events(filters: Annotated[EventFilters, Query()], db: DbSession):
    return event_service.search(db, filters)


@router.get("/managed", response_model=list[ManagedEventResponse], dependencies=organizers_only)
def managed_events(db: DbSession, user: CurrentUser):
    return event_service.list_managed(db, user)


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED, dependencies=organizers_only)
def create_event(data: EventIn, db: DbSession, user: CurrentUser):
    return event_service.create(db, user, data)


@router.put("/{event_id}", response_model=EventResponse, dependencies=organizers_only)
def update_event(event_id: int, data: EventIn, db: DbSession, user: CurrentUser, background: BackgroundTasks):
    return event_service.update(db, user, event_id, data, background)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=organizers_only)
def delete_event(event_id: int, db: DbSession, user: CurrentUser):
    event_service.delete(db, user, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventResponse, dependencies=organizers_only)
def add_seats(event_id: int, data: AddSeats, db: DbSession, user: CurrentUser):
    return event_service.add_seats(db, user, event_id, data.seats)
