from fastapi import APIRouter, BackgroundTasks, status

from app.api.deps import CurrentUser, DbSession
from app.schemas.booking import BookingResponse, BookRequest
from app.services import booking as booking_service

router = APIRouter(tags=["bookings"])


@router.post("/events/{event_id}/book", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
def book_tickets(event_id: int, data: BookRequest, db: DbSession, user: CurrentUser, background: BackgroundTasks):
    return booking_service.book(db, user, event_id, data.tickets, background)


@router.get("/bookings/me", response_model=list[BookingResponse])
def my_bookings(db: DbSession, user: CurrentUser):
    return booking_service.list_for_user(db, user)


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(booking_id: int, db: DbSession, user: CurrentUser, background: BackgroundTasks):
    return booking_service.cancel(db, user, booking_id, background)
