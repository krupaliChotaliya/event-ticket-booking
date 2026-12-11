# Event Ticket Booking System

Full-stack ticket booking app: a FastAPI + PostgreSQL REST API and a React + Tailwind SPA. Users browse, search and book events; admins manage events and seat capacity. Backend built test-first (Red → Green → Refactor).

## Contents

- [Features](#features)
- [Business Rules](#business-rules)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Running Tests](#running-tests)
- [API Reference](#api-reference)
- [Design Decisions](#design-decisions)
- [Screenshots](#screenshots)
- [Test Report](#test-report)
- [My AI Usage](#my-ai-usage)

## Features

**User**
- Register / log in (JWT)
- Browse upcoming events
- Search by name, venue, category, date range and price range
- Book tickets: the Book button is disabled if the event is sold out or has started
- View and cancel own bookings

**Admin**
- Create, update and delete events
- Add seats to an event

## Business Rules

- **Unique event code:** create/update with an existing code is rejected (`409`).
- **Ticket count:** integer, `>= 1`, `<= seats available`. Invalid requests are rejected and seats stay unchanged.
- **No past events:** events that have already started cannot be booked.
- **Booking record:** stores user, event, tickets, total price (price at booking time × tickets), booked-at timestamp and status (`confirmed` / `cancelled`).
- **Cancellation:** owner only, before the event starts, once. Seats are returned to the event.

## Tech Stack

| | |
|---|---|
| Backend | Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2 |
| Database | PostgreSQL |
| Auth | JWT (PyJWT), bcrypt |
| Frontend | React, Vite, React Router, Tailwind CSS, HTML5, CSS3 |
| Testing | pytest, pytest-cov, Vitest, React Testing Library |

## Architecture

```
backend/
  app/
    api/routes/     HTTP layer: request parsing, status codes
    services/       business rules
    repositories/   database access
    models/         SQLAlchemy models
    schemas/        Pydantic request/response models
    core/           config, security
    db/             engine, session
  alembic/          migrations
  tests/
frontend/
  src/
    api/  components/  context/  pages/  tests/
prompts/            raw AI chat history
```

Routes stay thin and delegate to services; services own the business rules and depend on repositories, which keeps the rules testable on their own.

**Data model**

- `User`: id, name, email (unique), password_hash, role (`user` | `admin`)
- `Event`: id, code (unique), name, venue, category (`concert` | `conference` | `sports` | `theatre`), starts_at, ticket_price, seats_available
- `Booking`: id, user_id, event_id, tickets, total_price, booked_at, status (`confirmed` | `cancelled`)

## Getting Started

**Prerequisites:** Python 3.12+, Node.js 20+, PostgreSQL 15+

### Database

```sql
CREATE DATABASE event_booking;
CREATE DATABASE event_booking_test;
```

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET
alembic upgrade head
python -m app.seed                 # creates the admin user
uvicorn app.main:app --reload      # http://localhost:8000/docs
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env               # VITE_API_URL=http://localhost:8000
npm run dev                        # http://localhost:5173
```

## Running Tests

```bash
cd backend && pytest --cov=app --cov-report=term-missing
cd frontend && npm test -- --coverage
```

## API Reference

All endpoints except register/login require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register |
| POST | `/api/auth/login` | Public | Log in, returns JWT |
| GET | `/api/events` | User | Upcoming events |
| GET | `/api/events/search` | User | Filter by `name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price` |
| POST | `/api/events` | Admin | Create event |
| PUT | `/api/events/{id}` | Admin | Update event |
| DELETE | `/api/events/{id}` | Admin | Delete event |
| POST | `/api/events/{id}/book` | User | Book tickets: `{ "tickets": 2 }` |
| POST | `/api/events/{id}/add-seats` | Admin | Add seats: `{ "seats": 50 }` |
| GET | `/api/bookings/me` | User | Current user's bookings |
| POST | `/api/bookings/{id}/cancel` | Owner | Cancel booking |

**Errors:** `400` invalid request · `401` unauthenticated · `403` forbidden · `404` not found · `409` conflict. Body: `{ "detail": "<message>" }`.

## Design Decisions

- **Atomic seat updates:** booking decrements seats with a conditional `UPDATE ... WHERE seats_available >= :tickets`, so concurrent requests can't oversell.
- **Price snapshot:** `total_price` is calculated and stored at booking time, so later price changes don't affect existing bookings.
- **Transactional cancel:** status change and seat return happen in one transaction.
- **Separate test database:** tests run against real PostgreSQL, not mocks or SQLite.

## Screenshots

Stored in `docs/screenshots/`: login/register, events dashboard, booking, My Bookings, admin panel.

## Test Report

Coverage reports for backend (pytest-cov) and frontend (Vitest) are in `docs/test-report/`.

## My AI Usage

**Tools:** Claude Code (Claude Opus 5.5) in VS Code.

**How I used it**
- Reviewing the brief and planning the implementation order
- Project structure and API design
- Writing tests and implementation code in the TDD cycle
- Debugging and refactoring
- Drafting this README

Commits where AI was used carry a `Co-authored-by` trailer. Full, unedited chat history is in [`prompts/`](prompts/).

**Reflection**

AI handled planning, boilerplate and the first drafts of tests, which let me focus on business rules, edge cases and reviewing the output. I read and understood every change before committing it.
