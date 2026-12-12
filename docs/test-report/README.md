# Test Report

## Summary

| Suite | Tests run | Passed | Failed | Coverage | Runs against |
|---|---|---|---|---|---|
| Backend (pytest) | 119 | 119 | 0 | 97% | Real PostgreSQL test database |
| Frontend (Vitest + Testing Library + axe) | 42 | 42 | 0 | 90% | jsdom (simulated browser), mocked API |

**How to read this:** each row is one automated test. The text says the behaviour that must hold (the *expected* result). The last column is what actually happened when the test ran on the last run. Tests were written before the code (red → green → refactor), as the git history shows.

**Run them yourself**
```bash
cd backend  && pytest -v --cov=app --cov-report=term-missing
cd frontend && npm test -- --coverage
```
Raw console output: [`backend.txt`](backend.txt) · [`frontend.txt`](frontend.txt)

**What the tests cover:** every business rule from the brief (unique event code, ticket limits, no booking past events, price snapshot, cancel once and only before the event), sign-up and email verification, roles and ownership, organizer stats, email notifications, security checks and accessibility.

---

# Backend tests

### Bookings: book and cancel (18)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Book creates confirmed booking and reduces seats | ✅ Passed |
| 2 | Booking keeps price from booking time | ✅ Passed |
| 3 | Book can take the last seats | ✅ Passed |
| 4 | Book rejects invalid ticket count[0] | ✅ Passed |
| 5 | Book rejects invalid ticket count[-1] | ✅ Passed |
| 6 | Book rejects invalid ticket count[1.5] | ✅ Passed |
| 7 | Book rejects invalid ticket count[abc] | ✅ Passed |
| 8 | Book rejects more tickets than seats | ✅ Passed |
| 9 | Book rejects past event | ✅ Passed |
| 10 | Book missing event returns 404 | ✅ Passed |
| 11 | Book requires login | ✅ Passed |
| 12 | My bookings lists only own bookings with event | ✅ Passed |
| 13 | My bookings requires login | ✅ Passed |
| 14 | Cancel marks booking cancelled and returns seats | ✅ Passed |
| 15 | Cancel rejects other users booking | ✅ Passed |
| 16 | Cancel twice is rejected and seats returned once | ✅ Passed |
| 17 | Cancel rejects started event | ✅ Passed |
| 18 | Cancel missing booking returns 404 | ✅ Passed |

### CORS (which sites may call the API) (2)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Cors allows the frontend origin | ✅ Passed |
| 2 | Cors rejects other origins | ✅ Passed |

### Error handling (2)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | App error returns its status and detail | ✅ Passed |
| 2 | Unexpected error returns generic 500 | ✅ Passed |

### Organizer stats and event status (9)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Managed events show tickets booked seats left and revenue | ✅ Passed |
| 2 | Event status follows its start and end[starts0-ends0-upcoming] | ✅ Passed |
| 3 | Event status follows its start and end[starts1-ends1-ongoing] | ✅ Passed |
| 4 | Event status follows its start and end[starts2-ends2-completed] | ✅ Passed |
| 5 | Organizer sees only their events including completed | ✅ Passed |
| 6 | Admin sees all events | ✅ Passed |
| 7 | User cannot view managed events | ✅ Passed |
| 8 | Event end defaults to three hours after start | ✅ Passed |
| 9 | Event must end after it starts | ✅ Passed |

### Events: create, list, search, update, delete, seats, ownership (36)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Admin creates event | ✅ Passed |
| 2 | User cannot create event | ✅ Passed |
| 3 | Create event requires login | ✅ Passed |
| 4 | Create rejects duplicate code | ✅ Passed |
| 5 | Create rejects invalid data[invalid0] | ✅ Passed |
| 6 | Create rejects invalid data[invalid1] | ✅ Passed |
| 7 | Create rejects invalid data[invalid2] | ✅ Passed |
| 8 | Create rejects invalid data[invalid3] | ✅ Passed |
| 9 | List shows upcoming events by date | ✅ Passed |
| 10 | List requires login | ✅ Passed |
| 11 | Search filters events[params0-expected0] | ✅ Passed |
| 12 | Search filters events[params1-expected1] | ✅ Passed |
| 13 | Search filters events[params2-expected2] | ✅ Passed |
| 14 | Search filters events[params3-expected3] | ✅ Passed |
| 15 | Search filters events[params4-expected4] | ✅ Passed |
| 16 | Search filters events[params5-expected5] | ✅ Passed |
| 17 | Search filters events[params6-expected6] | ✅ Passed |
| 18 | Admin updates event | ✅ Passed |
| 19 | Update rejects code of another event | ✅ Passed |
| 20 | Update missing event returns 404 | ✅ Passed |
| 21 | User cannot update event | ✅ Passed |
| 22 | Admin deletes event | ✅ Passed |
| 23 | Delete missing event returns 404 | ✅ Passed |
| 24 | User cannot delete event | ✅ Passed |
| 25 | Admin adds seats | ✅ Passed |
| 26 | Add seats rejects invalid number[0] | ✅ Passed |
| 27 | Add seats rejects invalid number[-5] | ✅ Passed |
| 28 | Add seats rejects invalid number[1.5] | ✅ Passed |
| 29 | Add seats rejects invalid number[abc] | ✅ Passed |
| 30 | Add seats to missing event returns 404 | ✅ Passed |
| 31 | User cannot add seats | ✅ Passed |
| 32 | Delete rejects event with bookings | ✅ Passed |
| 33 | Organizer creates an event they own | ✅ Passed |
| 34 | Organizer manages their own event | ✅ Passed |
| 35 | Organizer cannot manage another organizers event | ✅ Passed |
| 36 | Admin manages any event | ✅ Passed |

### Health check (2)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Database connection | ✅ Passed |
| 2 | Health endpoint | ✅ Passed |

### Login (4)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Login returns token for user | ✅ Passed |
| 2 | Login email is case insensitive | ✅ Passed |
| 3 | Login rejects wrong password | ✅ Passed |
| 4 | Login rejects unknown email | ✅ Passed |

### Current user (3)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Me returns logged in user | ✅ Passed |
| 2 | Me requires token | ✅ Passed |
| 3 | Me rejects invalid token | ✅ Passed |

### Email notifications (6)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Booking confirmation email | ✅ Passed |
| 2 | Booking cancellation email | ✅ Passed |
| 3 | Failed booking sends no email | ✅ Passed |
| 4 | Changing the venue emails everyone with a confirmed booking | ✅ Passed |
| 5 | Changing the time emails attendees | ✅ Passed |
| 6 | Other changes send no email | ✅ Passed |

### Registration (11)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Register returns created user | ✅ Passed |
| 2 | Register stores hashed password | ✅ Passed |
| 3 | Register rejects duplicate email | ✅ Passed |
| 4 | Register rejects invalid email | ✅ Passed |
| 5 | Register rejects short password | ✅ Passed |
| 6 | Register rejects blank name | ✅ Passed |
| 7 | Register as organizer | ✅ Passed |
| 8 | Register cannot create an admin | ✅ Passed |
| 9 | Register rejects same email in other case | ✅ Passed |
| 10 | Register rejects password longer than bcrypt limit | ✅ Passed |
| 11 | Register accepts the shortest and longest password | ✅ Passed |

### Passwords, tokens and security headers (9)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Password is hashed and verifiable | ✅ Passed |
| 2 | Access token contains user id | ✅ Passed |
| 3 | Invalid token is rejected | ✅ Passed |
| 4 | Expired token is rejected | ✅ Passed |
| 5 | Weak jwt secret is refused | ✅ Passed |
| 6 | Token signed with another secret is rejected | ✅ Passed |
| 7 | Token for a deleted user is rejected | ✅ Passed |
| 8 | Responses carry security headers | ✅ Passed |
| 9 | A failing mail server does not break the request | ✅ Passed |

### Email verification code (17)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | Register emails a code and leaves user unverified | ✅ Passed |
| 2 | Login is blocked until the email is verified | ✅ Passed |
| 3 | Correct code verifies the email and logs in | ✅ Passed |
| 4 | Wrong code is rejected | ✅ Passed |
| 5 | Expired code is rejected | ✅ Passed |
| 6 | Code is locked after too many wrong attempts | ✅ Passed |
| 7 | Resend sends a fresh working code | ✅ Passed |
| 8 | Resend does not reveal unknown emails | ✅ Passed |
| 9 | Registration skips verification when turned off | ✅ Passed |
| 10 | Resend is throttled right after a code was sent | ✅ Passed |
| 11 | Resend works again after the cooldown | ✅ Passed |
| 12 | A code cannot be used twice | ✅ Passed |
| 13 | Verifying an unknown email gives the same error | ✅ Passed |
| 14 | Malformed codes are rejected[12345] | ✅ Passed |
| 15 | Malformed codes are rejected[1234567] | ✅ Passed |
| 16 | Malformed codes are rejected[abcdef] | ✅ Passed |
| 17 | Malformed codes are rejected[12 456] | ✅ Passed |

---

# Frontend tests

### Accessibility (axe scan and screen-reader checks) (6)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | login page has no accessibility violations | ✅ Passed |
| 2 | register page has no accessibility violations | ✅ Passed |
| 3 | verify page has no accessibility violations | ✅ Passed |
| 4 | manage page has no accessibility violations | ✅ Passed |
| 5 | seat usage is exposed to screen readers as a progress bar | ✅ Passed |
| 6 | status filter buttons tell screen readers which one is selected | ✅ Passed |

### Route protection by login and role (4)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | sends visitors without a session to the login page | ✅ Passed |
| 2 | shows the page to a logged-in user | ✅ Passed |
| 3 | keeps users without the right role out | ✅ Passed |
| 4 | lets users with an allowed role in | ✅ Passed |

### Login and register page (5)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | logs in, stores the token and opens the home page | ✅ Passed |
| 2 | shows the server error when login fails | ✅ Passed |
| 3 | registers a new user and logs them in when no email check is needed | ✅ Passed |
| 4 | sends a new organizer to enter the emailed code | ✅ Passed |
| 5 | sends an unverified user who logs in to the code page | ✅ Passed |

### Events dashboard page (7)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | lists the events from the API | ✅ Passed |
| 2 | disables Book for sold-out and already started events | ✅ Passed |
| 3 | searches with the selected category | ✅ Passed |
| 4 | shows a message when nothing matches | ✅ Passed |
| 5 | books tickets, updates the seats and shows a message | ✅ Passed |
| 6 | cannot pick more tickets than seats left | ✅ Passed |
| 7 | shows the server error inside the booking window | ✅ Passed |

### Manage events page (organizer/admin) (10)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | shows each event with its status, tickets booked and seats left | ✅ Passed |
| 2 | sums up the tickets sold across events | ✅ Passed |
| 3 | filters events by status | ✅ Passed |
| 4 | creates an event and refreshes the list | ✅ Passed |
| 5 | sends the end time when one is entered | ✅ Passed |
| 6 | shows the server error when the event code already exists | ✅ Passed |
| 7 | edits an event with its current values filled in | ✅ Passed |
| 8 | adds seats to an event | ✅ Passed |
| 9 | deletes an event after confirming | ✅ Passed |
| 10 | explains why an event with bookings cannot be deleted | ✅ Passed |

### My Bookings page (6)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | lists the bookings with tickets, total and status | ✅ Passed |
| 2 | shows Cancel only for confirmed bookings of events that have not started | ✅ Passed |
| 3 | cancels a booking after confirming | ✅ Passed |
| 4 | keeps the booking when you choose Keep booking | ✅ Passed |
| 5 | shows the server error inside the cancel window | ✅ Passed |
| 6 | shows a friendly message when there are no bookings | ✅ Passed |

### Verify email page (4)

| # | What is tested → expected behaviour | Actual result |
|---|---|---|
| 1 | verifies the code, logs the user in and opens the home page | ✅ Passed |
| 2 | shows the server error for a wrong code | ✅ Passed |
| 3 | asks for a new code | ✅ Passed |
| 4 | goes back to login when it does not know the email | ✅ Passed |
