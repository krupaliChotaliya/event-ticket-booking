from datetime import timedelta
from decimal import Decimal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, model_validator

from app.models import Category


class EventIn(BaseModel):
    """Body for creating or replacing an event."""

    code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: Category
    starts_at: AwareDatetime
    ends_at: AwareDatetime | None = None  # defaults to 3 hours after the start
    ticket_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    seats_available: int = Field(ge=0)

    @model_validator(mode="after")
    def set_or_check_end(self):
        if self.ends_at is None:
            self.ends_at = self.starts_at + timedelta(hours=3)
        elif self.ends_at <= self.starts_at:
            raise ValueError("ends_at must be after starts_at")
        return self


class EventResponse(EventIn):
    model_config = ConfigDict(from_attributes=True)

    id: int
    organizer_id: int | None
    ticket_price: float


class ManagedEventResponse(EventResponse):
    """An event as the organizer sees it: with its status and booking numbers."""

    status: str  # upcoming, ongoing or completed
    tickets_booked: int = 0
    revenue: float = 0


class EventFilters(BaseModel):
    """Optional search filters, passed as query parameters."""

    name: str | None = None
    venue: str | None = None
    category: Category | None = None
    date_from: AwareDatetime | None = None
    date_to: AwareDatetime | None = None
    min_price: float | None = None
    max_price: float | None = None


class AddSeats(BaseModel):
    seats: int = Field(gt=0)
