from fastapi import FastAPI

from app.api import health

app = FastAPI(title="Event Ticket Booking API")
app.include_router(health.router, prefix="/api")
