# EventHive API

A backend for managing community events and ticket bookings. Organizers create and manage events with a fixed number of seats. Attendees browse events, book tickets, and cancel bookings. Seat counts stay correct even when many people book at the same time.

| | Link |
| :--- | :--- |
| **Live API** | https://b8-assignment-02.vercel.app |
| **GitHub repository** | https://github.com/Faruque23/B8-Assignment-02 |
| **Interview video** | 

---

## Tech Stack

| Area | Choice |
| :--- | :--- |
| Runtime | Node.js 22 or 24 (LTS) |
| Language | TypeScript, strict mode |
| Framework | Express 5 |
| Database | PostgreSQL (Supabase), using the native `pg` Pool. No ORM. |
| Queries | Raw SQL, always parameterized (`$1, $2, ...`) |
| Auth | `jsonwebtoken` for JWTs, `bcrypt` (10 salt rounds) for passwords |
| Validation | Zod, through a custom validation middleware |
| Errors | A custom `AppError` class and one central error-handling middleware |

## Features

- **Two roles.** `attendee` and `organizer`. Organizers can do everything attendees can, plus manage their own events. They cannot book their own events.
- **Seat inventory.** Booking locks the event row in a transaction, so seats can never be oversold.
- **Exact prices.** `total_price` is calculated inside PostgreSQL with `NUMERIC`, so there are no floating-point rounding errors.
- **Seat recalculation.** When an organizer changes `total_seats`, available seats become the new total minus confirmed tickets sold.
- **Database-level rules.** `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints back up the application checks. A trigger refreshes `updated_at` on every update.

---

## Project Structure

Each feature module follows `route → controller → service`. SQL lives in the service layer.

```text
api/index.js                    # Vercel serverless entry (loads the built app)
src/
├── app.ts                      # Express app, middleware and route mounting
├── server.ts                   # Starts the server locally and exports the app for Vercel
├── config/
│   ├── env.ts                  # Loads and validates environment variables
│   └── db.ts                   # PostgreSQL connection pool
├── db/
│   ├── schema.ts               # Tables, constraints, indexes and triggers
│   └── migrate.ts              # Applies the schema (safe to run more than once)
├── middleware/
│   ├── auth.middleware.ts      # JWT verification and role checks
│   ├── validate.middleware.ts  # Zod validation for body, params and query
│   └── error.middleware.ts     # Central error handler and 404 handler
├── modules/
│   ├── auth/                   # signup, login
│   ├── event/                  # create, list, get, update, delete
│   └── booking/                # book, my bookings, cancel
├── routes/index.ts             # Mounts every module under /api/v1
├── types/express.d.ts          # Adds req.user to Express's Request type
└── utils/                      # AppError, sendResponse, jwt, withTransaction, shared schemas
```

---

## Getting Started

### 1. Install

```bash
git clone https://github.com/Faruque23/B8-Assignment-02.git
cd B8-Assignment-02
npm install
```

### 2. Configure environment variables

Copy the example file and fill in your own values:

```bash
cp .env.example .env
```

```env
PORT=5000
DATABASE_URL=postgresql://postgres.your-project-ref:your-password@aws-1-ap-south-1.pooler.supabase.com:5432/postgres
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

| Variable | Required | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string. With Supabase, use the **Session pooler** URI. URL-encode special characters in the password (`@` becomes `%40`, `#` becomes `%23`). |
| `JWT_SECRET` | Yes | Secret used to sign tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `JWT_EXPIRES_IN` | No | Token lifetime. Defaults to `7d`. |
| `PORT` | No | Server port. Defaults to `5000`. |

### 3. Create the database tables

```bash
npm run db:migrate
```

### 4. Run

```bash
npm run dev       # development, restarts on file changes
npm run build     # compile TypeScript to dist/
npm start         # run the compiled build
```

| Script | Purpose |
| :--- | :--- |
| `dev` | Run from source with auto-reload |
| `build` | Compile to `dist/` |
| `start` | Run `dist/server.js` |
| `typecheck` | Type-check without emitting files |
| `db:migrate` | Create tables from source |
| `db:migrate:prod` | Create tables from the compiled build |

---

## Database Schema

### `users`

| Column | Type | Rules |
| :--- | :--- | :--- |
| `id` | `SERIAL` | Primary key |
| `name` | `VARCHAR(100)` | Not null |
| `email` | `VARCHAR(255)` | Not null, unique, stored in lowercase |
| `password` | `TEXT` | Not null, bcrypt hash, never returned |
| `role` | `VARCHAR(20)` | Default `attendee`, must be `attendee` or `organizer` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | Set automatically |

### `events`

| Column | Type | Rules |
| :--- | :--- | :--- |
| `id` | `SERIAL` | Primary key |
| `title` | `VARCHAR(255)` | Not null |
| `description` | `TEXT` | Not null |
| `category` | `VARCHAR(50)` | Not null |
| `date` | `TIMESTAMPTZ` | Not null |
| `location` | `VARCHAR(255)` | Not null |
| `total_seats` | `INTEGER` | Greater than 0 |
| `available_seats` | `INTEGER` | Between 0 and `total_seats` |
| `price` | `NUMERIC(10,2)` | 0 or greater |
| `organizer_id` | `INTEGER` | References `users(id)` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | Set automatically |

### `bookings`

| Column | Type | Rules |
| :--- | :--- | :--- |
| `id` | `SERIAL` | Primary key |
| `event_id` | `INTEGER` | References `events(id)`, `ON DELETE CASCADE` |
| `attendee_id` | `INTEGER` | References `users(id)` |
| `tickets_booked` | `INTEGER` | Greater than 0 |
| `total_price` | `NUMERIC(10,2)` | `tickets_booked × event.price` |
| `status` | `VARCHAR(20)` | Default `confirmed`, must be `confirmed` or `cancelled` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | Set automatically |

---

## Authentication

- Log in to receive a JWT. Its payload is `{ "id": <user id>, "role": "<role>" }`.
- Send the token in the `Authorization` header. Both formats are accepted:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Authorization: <JWT_TOKEN>`
- A missing, malformed, expired or invalid token returns `401`. A valid token with the wrong role returns `403`.
- On routes with an `:id`, a missing resource returns `404` before any ownership check returns `403`.

---

## API Reference

Base URL: `/api/v1`

| # | Method | Endpoint | Access |
| :--- | :--- | :--- | :--- |
| 1 | `POST` | `/auth/signup` | Public |
| 2 | `POST` | `/auth/login` | Public |
| 3 | `POST` | `/events` | Organizer |
| 4 | `GET` | `/events` | Public |
| 5 | `GET` | `/events/:id` | Public |
| 6 | `PATCH` | `/events/:id` | Organizer who owns the event |
| 7 | `DELETE` | `/events/:id` | Organizer who owns the event |
| 8 | `POST` | `/bookings` | Attendee or organizer |
| 9 | `GET` | `/bookings` | Any logged-in user |
| 10 | `PATCH` | `/bookings/:id/cancel` | Owner of the booking |

### 1. Sign up

`POST /api/v1/auth/signup`

`role` is optional and defaults to `attendee`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure · `409` email already registered

### 2. Log in

`POST /api/v1/auth/login`

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation failure · `401` invalid email or password (same message for both)

### 3. Create an event

`POST /api/v1/events` · Organizer only · Requires `Authorization`

`organizer_id` comes from the token. `available_seats` starts equal to `total_seats`.

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` validation failure · `401` missing or invalid token · `403` caller is not an organizer

### 4. List events

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript`

`search` is optional. It does a case-insensitive partial match on `title` or `description`. Results are ordered newest first.

**200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

No matches returns `200` with `"data": []`.

### 5. Get one event

`GET /api/v1/events/:id`

**200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id · `404` event not found

### 6. Update an event

`PATCH /api/v1/events/:id` · Organizer who owns the event · Requires `Authorization`

Updatable fields are `title`, `description`, `category`, `date`, `location`, `total_seats` and `price`. At least one is required, and only the fields sent are changed.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Seat rule.** When `total_seats` changes, `available_seats` becomes the new total minus confirmed tickets already sold. If the new total is lower than tickets sold, the request is rejected with `400`. For example, 50 seats with 10 sold, updated to 60, gives 50 available. Changing `price` only affects future bookings.

**200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

Errors: `400` validation failure, empty body, or `total_seats` below tickets sold · `401` · `403` not the owner · `404` event not found

### 7. Delete an event

`DELETE /api/v1/events/:id` · Organizer who owns the event · Requires `Authorization`

An event with any `confirmed` booking cannot be deleted. Its `cancelled` bookings are removed together with it.

**200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

### 8. Book tickets

`POST /api/v1/bookings` · Attendee or organizer · Requires `Authorization`

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Rules, checked in this order:

1. The event must exist, or the response is `404`.
2. Organizers cannot book their own event, or the response is `403`.
3. The event must not have passed, or the response is `400`.
4. Enough seats must be available, or the response is `400`.
5. `total_price` is set to `event.price × tickets_booked`.
6. `available_seats` is reduced and the booking is saved as `confirmed`.

**201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation failure, insufficient seats, or event already passed · `401` · `403` organizer booking own event · `404` event not found

### 9. My bookings

`GET /api/v1/bookings` · Any logged-in user · Requires `Authorization`

Returns only the caller's bookings, newest first.

**200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

No bookings returns `200` with `"data": []`. Errors: `401` missing or invalid token

### 10. Cancel a booking

`PATCH /api/v1/bookings/:id/cancel` · Owner of the booking · Requires `Authorization`

Rules, checked in this order:

1. The booking must exist, or the response is `404`. It must belong to the caller, or the response is `403`.
2. It must not already be cancelled, or the response is `409`.
3. The event must not have started, or the response is `400`.
4. The status becomes `cancelled`, and the tickets are added back to `available_seats`.

**200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Errors: `400` invalid id or event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## Error Responses

Every error uses the same shape. Validation errors include an `errors` array.

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

Business-rule errors return a clear message, for example:

```json
{
  "success": false,
  "message": "Insufficient available seats for this event"
}
```

Stack traces and raw SQL errors are never sent to the client.

| Status | Meaning |
| :--- | :--- |
| `200` | Successful `GET`, `PATCH` or `DELETE` |
| `201` | Resource created |
| `400` | Validation failure, invalid input, or a business rule was broken |
| `401` | Missing, expired or invalid token |
| `403` | Wrong role, or the resource belongs to someone else |
| `404` | Resource not found |
| `409` | Duplicate email, or booking already cancelled |
| `500` | Unexpected server error |

---

## Deployment

The API is deployed on **Vercel** as a serverless function, and the database is hosted on **Supabase**.

- Live URL: https://b8-assignment-02.vercel.app
- Base URL for the API: `https://b8-assignment-02.vercel.app/api/v1`

| Vercel setting | Value |
| :--- | :--- |
| Framework preset | Other |
| Build command | `npm run build` (set in `vercel.json`) |
| Entry point | `api/index.js`, which loads the compiled app from `dist/server.js` |
| Environment variables | `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` |

`vercel.json` sends every request to `api/index.js`. Every push to `main` redeploys automatically. Run `npm run db:migrate` once against the production database before the first deploy.
