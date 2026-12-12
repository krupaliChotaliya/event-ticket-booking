from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, bookings, events, health
from app.core.config import settings
from app.core.errors import register_exception_handlers

app = FastAPI(title="Event Ticket Booking API")
register_exception_handlers(app)
app.add_middleware(
    CORSMiddleware, allow_origins=[settings.frontend_url], allow_methods=["*"], allow_headers=["*"]
)
app.include_router(health.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(events.router, prefix="/api")
app.include_router(bookings.router, prefix="/api")
