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
- [Security Notes](#security-notes)
- [Screenshots](#screenshots)
- [Test Report](#test-report)
- [My AI Usage](#my-ai-usage)

## Features

**User**
- Register / log in (JWT); new accounts confirm their email with a 6-digit code
- Browse upcoming events
- Search by name, venue, category, date range and price range
- Book tickets: the Book button is disabled if the event is sold out or has started
- View and cancel own bookings
- Email on booking confirmed / cancelled, and when a booked event's venue or time changes

**Organizer**
- Create, update, delete and add seats to their own events
- Manage page: tickets booked, seats left, revenue and status (upcoming / ongoing / completed) per event

**Admin**
- Everything an organizer can do, for all events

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
cp .env.example .env               # DATABASE_URL, TEST_DATABASE_URL, JWT_SECRET_KEY (32+ chars)
alembic upgrade head
uvicorn app.main:app --reload      # http://localhost:8000/docs
```

**Email:** without `SMTP_HOST` in `.env`, emails (including verification codes) are printed in the backend console. For real email set `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` (Gmail needs an app password) and `EMAIL_FROM`. Set `EMAIL_VERIFICATION_REQUIRED=false` to skip the code step.

**Admin user:** sign-up only creates attendees and organizers. Register normally, then run `UPDATE users SET role = 'admin' WHERE email = '<email>';`.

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
| POST | `/api/auth/login` | Public | Log in, returns JWT (403 until email is verified) |
| POST | `/api/auth/verify-email` | Public | Check the emailed code, returns JWT |
| POST | `/api/auth/resend-code` | Public | New code (max once per minute) |
| GET | `/api/auth/me` | User | Current user |
| GET | `/api/events` | User | Upcoming events |
| GET | `/api/events/search` | User | Filter by `name`, `venue`, `category`, `date_from`, `date_to`, `min_price`, `max_price` |
| GET | `/api/events/managed` | Organizer | Own events (all for admin) with status, tickets booked, revenue |
| POST | `/api/events` | Organizer | Create event |
| PUT | `/api/events/{id}` | Organizer (own) | Update event |
| DELETE | `/api/events/{id}` | Organizer (own) | Delete event |
| POST | `/api/events/{id}/book` | User | Book tickets: `{ "tickets": 2 }` |
| POST | `/api/events/{id}/add-seats` | Organizer (own) | Add seats: `{ "seats": 50 }` |
| GET | `/api/bookings/me` | User | Current user's bookings |
| POST | `/api/bookings/{id}/cancel` | Owner | Cancel booking |

**Errors:** `400` invalid request · `401` unauthenticated · `403` forbidden · `404` not found · `409` conflict. Body: `{ "detail": "<message>" }`.

## Design Decisions

- **Atomic seat updates:** booking decrements seats with a conditional `UPDATE ... WHERE seats_available >= :tickets`, so concurrent requests can't oversell.
- **Price snapshot:** `total_price` is calculated and stored at booking time, so later price changes don't affect existing bookings.
- **Transactional cancel:** status change and seat return happen in one transaction.
- **Separate test database:** tests run against real PostgreSQL, not mocks or SQLite.

## Security Notes

**Checked:** `bandit` (backend code), `pip-audit` (Python packages), `npm audit`, axe accessibility scans in the frontend tests. Production dependencies have no known vulnerabilities; the three `npm audit` findings are in dev-only test tooling.

**In place**
- Passwords hashed with bcrypt (max 72 chars); JWT secret must be 32+ characters.
- Sign-up cannot create admins; organizer/admin routes check role and ownership on the server.
- Verification codes are hashed, expire in 10 minutes, lock after 5 wrong tries, and can be resent once a minute.
- Login, resend and verify errors never reveal whether an email exists.
- SQL goes through SQLAlchemy (no string-built queries); input is validated with Pydantic.
- Security headers (`nosniff`, `X-Frame-Options`, `Referrer-Policy`) and CORS limited to the frontend origin.
- Mail-server failures are logged and never break a request.

**Known limits**
- No login rate limiting (needs shared state, e.g. Redis); add it before production.
- The JWT is kept in `localStorage`, so an XSS bug would expose it; httpOnly cookies are the safer option.
- Registering with a taken email returns `409`, which reveals that the email exists (kept for clearer UX).

## Screenshots

**Sign up and verification**

| Login | Register | Verify email |
|---|---|---|
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) | ![Verify email](docs/screenshots/verify-email.png) |

**Browsing and booking**

| Events | Event list | Book tickets | Booking confirmed |
|---|---|---|---|
| ![Events](docs/screenshots/events.png) | ![Event list](docs/screenshots/events-list.png) | ![Booking](docs/screenshots/booking.png) | ![Booking confirmed](docs/screenshots/booking-confirmed.png) |

**My Bookings**

![My bookings](docs/screenshots/my-bookings.png)

**Organizer / admin: manage events**

| Manage events | New event | Edit event |
|---|---|---|
| ![Manage](docs/screenshots/manage.png) | ![New event](docs/screenshots/new-event.png) | ![Edit event](docs/screenshots/edit-event.png) |

**Email notifications** (personal details blurred)

![Verification code email](docs/screenshots/email-verification-code.png)
![Booking confirmed email](docs/screenshots/email-booking-confirmed.png)
![Booking cancelled email](docs/screenshots/email-booking-cancelled.png)

## Test Report

| Suite | Tests | Coverage | Full report |
|---|---|---|---|
| Backend (pytest, real PostgreSQL) | 119 passed | 97% | [test-by-test report](docs/test-report/README.md) |
| Frontend (Vitest + Testing Library, incl. axe accessibility) | 42 passed | 90% | [test-by-test report](docs/test-report/README.md) |

Regenerate: `cd backend && pytest -v --cov=app --cov-report=term-missing` and `cd frontend && npx vitest run --coverage`.

The git history shows red-green-refactor: test commits come before the code that makes them pass.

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
