from decimal import Decimal

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from app.models import Category


class EventIn(BaseModel):
    """Body for creating or replacing an event."""

    code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: Category
    starts_at: AwareDatetime
    ticket_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    seats_available: int = Field(ge=0)


class EventResponse(EventIn):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ticket_price: float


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
