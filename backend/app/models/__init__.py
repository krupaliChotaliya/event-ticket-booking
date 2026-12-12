"""Importing this package registers every model's table on Base.metadata."""

from app.db.base import Base
from app.models.booking import Booking, BookingStatus
from app.models.event import Category, Event
from app.models.user import Role, User

__all__ = ["Base", "Booking", "BookingStatus", "Category", "Event", "Role", "User"]
