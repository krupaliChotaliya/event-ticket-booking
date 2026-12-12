from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.event import EventResponse


class BookRequest(BaseModel):
    tickets: int = Field(ge=1)


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: str
    event: EventResponse
