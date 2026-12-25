# 🐝 EventHive – Event & Ticket Booking API

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

**Live API:** https://event-hive-platform.vercel.app
**Base URL:** `https://event-hive-platform.vercel.app/api/v1`

---

## ✨ Features

- JWT-based authentication with two roles: `attendee` and `organizer`
- Organizers can create, update and delete their own events
- Public event browsing with case-insensitive search (title / description)
- Ticket booking with automatic seat validation and price calculation
- Booking cancellation with automatic seat restoration
- Seat adjustment logic when an organizer changes `total_seats`
- Centralized error handling with a custom `AppError` class
- Parameterized raw SQL only (no ORM) to prevent SQL injection
- Database-level integrity using `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Node.js (LTS 22.x / 24.x) | Runtime |
| TypeScript (strict mode) | Language |
| Express.js 5.x | Web framework |
| PostgreSQL + `pg` (Pool) | Database (no ORM) |
| bcrypt | Password hashing |
| jsonwebtoken | JWT generation & verification |
| Zod | Request validation |
| Vercel | Deployment |

---

## 📂 Project Structure

```
├── README.md
├── package.json
├── tsconfig.json
├── vercel.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   └── error.middleware.ts
    ├── types/
    ├── utils/
    └── modules/
        ├── auth/
        ├── event/
        └── booking/
```

Each module follows a layered architecture: **route → controller → service → (repository)**.

---

## 🗄️ Database Schema

### `users`
| Field | Rules |
|---|---|
| id | Primary key |
| name | Required |
| email | Unique, required |
| password | Required (hashed, never returned) |
| role | `attendee` (default) or `organizer` |
| created_at / updated_at | Auto timestamps |

### `events`
| Field | Rules |
|---|---|
| id | Primary key |
| title, description, category, location | Required |
| date | Required |
| total_seats | Required, > 0 |
| available_seats | Required, between 0 and `total_seats` |
| price | Required, ≥ 0, decimal(10,2) |
| organizer_id | FK → `users.id` |
| created_at / updated_at | Auto timestamps |

### `bookings`
| Field | Rules |
|---|---|
| id | Primary key |
| event_id | FK → `events.id` (cascade delete) |
| attendee_id | FK → `users.id` |
| tickets_booked | Required, > 0 |
| total_price | `tickets_booked * event.price`, decimal(10,2) |
| status | `confirmed` (default) or `cancelled` |
| created_at / updated_at | Auto timestamps |

---

## ⚙️ Getting Started

### Prerequisites

- Node.js 22.x or 24.x
- PostgreSQL database (local or hosted)

### 1. Clone and install

```bash
git clone <your-repository-url>
cd Event_Hive_Platform
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://user:password@host:5432/dbname
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
PORT=5000
```

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign JWT tokens |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |
| `PORT` | Server port |

### 3. Run the project

```bash
# Development
npm run dev

# Production build
npm run build
npm start
```

The server runs at `http://localhost:5000` (or your configured `PORT`).

---

## 🔐 Authentication

Protected endpoints require a JWT in the `Authorization` header. Both formats are accepted:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

- JWT payload: `{ "id": <user id>, "role": "<role>" }`
- Missing / invalid / expired token → `401`
- Valid token but wrong role or not the owner → `403`

---

## 🌐 API Endpoints

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/auth/signup` | Public | Register a new user |
| POST | `/api/v1/auth/login` | Public | Log in and receive a JWT |

### Events

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/events` | Organizer | Create an event |
| GET | `/api/v1/events` | Public | List all events (supports `?search=`) |
| GET | `/api/v1/events/:id` | Public | Get a single event with organizer details |
| PATCH | `/api/v1/events/:id` | Owner organizer | Update an event |
| DELETE | `/api/v1/events/:id` | Owner organizer | Delete an event |

### Bookings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/bookings` | Authenticated | Book tickets for an event |
| GET | `/api/v1/bookings` | Authenticated | Get the logged-in user's bookings |
| PATCH | `/api/v1/bookings/:id/cancel` | Booking owner | Cancel a booking |

---

## 📝 Request & Response Examples

### Signup

`POST /api/v1/auth/signup`

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional and defaults to `attendee`.

### Login

`POST /api/v1/auth/login`

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

### Create Event

`POST /api/v1/events` (organizer only)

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

### Update Event

`PATCH /api/v1/events/:id` (at least one field required)

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

### Book Tickets

`POST /api/v1/bookings`

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

### Standard Success Response

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

### Standard Error Response

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

---

## 📏 Business Rules

**Booking**
- Event must exist (`404`)
- An organizer cannot book their own event (`403`)
- Booking an event whose date has passed is rejected (`400`)
- `available_seats` must be ≥ `tickets_booked`, otherwise `400`
- `total_price = event.price * tickets_booked`
- `available_seats` is decremented on a successful booking

**Cancel booking**
- Booking must exist (`404`) and belong to the caller (`403`)
- Already cancelled bookings return `409`
- Cancelling after the event date has passed returns `400`
- Tickets are added back to the event's `available_seats`

**Update event**
- When `total_seats` changes: `available_seats = new_total_seats - confirmed_tickets_sold`
- If the result would be negative → `400`
- Price changes affect only future bookings

**Delete event**
- Events with confirmed bookings cannot be deleted (`400`)
- Cancelled bookings are removed with the event (cascade delete)

---

## 🚦 HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful GET, PATCH, DELETE |
| 201 | Resource created |
| 400 | Validation failure or business-rule violation |
| 401 | Missing, invalid or expired token |
| 403 | Insufficient permission or not the owner |
| 404 | Resource not found |
| 409 | Duplicate email or conflicting state |
| 500 | Unexpected server error |

---

## 🧪 Testing with Postman

1. Sign up an `organizer` and an `attendee`
2. Log in with each and copy the `data.token`
3. Use **Authorization → Bearer Token** for protected endpoints
4. Suggested flow: Create Event → Book → My Bookings → Update → Cancel → Delete

---

## Deployment

The project is deployed on Vercel. Set `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` and `PORT` in , then deploy:

```bash
npm run build
vercel --prod
