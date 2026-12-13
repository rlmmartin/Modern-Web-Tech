# HumberRooms

HumberRooms is a study room booking app for Humber students.
Students can see the available rooms, book a room for a time slot, and update or cancel their booking.
The app stops double booking, so two students can't book the same room at the same time.

## Technology Stack
- **Backend:** Node.js, Express 5, Mongoose 9, MongoDB Atlas
- **Frontend:** Next.js 16, React 19, React Router, Axios
- **Other:** dotenv, cors, morgan, nodemon

## Project Structure
```
Modern-Web-Tech/
├── backend/
│   ├── scripts/        # test scripts (testRooms.js, testBookings.js)
│   └── src/
│       ├── controllers/
│       ├── middleware/ # notFound, errorHandler
│       ├── models/     # Room, Booking
│       ├── routes/
│       ├── utils/      # bookingValidation.js
│       └── server.js
└── frontend/
    └── src/app/
        ├── APIs/       # roomApi.js, bookingApi.js
        ├── pages/
        └── utils/      # dateTime.js
```

## Installation
1. Clone the repo
   ```
   git clone https://github.com/rlmmartin/Modern-Web-Tech.git
   cd Modern-Web-Tech
   ```
2. Backend
   ```
   cd backend
   npm install
   npm run dev
   ```
   Runs on http://localhost:9000
3. Frontend (new terminal)
   ```
   cd frontend
   npm install
   npm run dev
   ```
   Runs on http://localhost:3000

## Configuration
Create `backend/.env` (see `backend/.env.example`):
```
PORT=9000
DATABASE_URL=your MongoDB Atlas connection string
```
`.env` is in `.gitignore`, so no secrets are pushed to GitHub.

## Database Relationship
**Room → has many → Bookings** (each Booking stores the `roomId` of its Room)

A room can't be deleted while it still has bookings (409).

---

## Rooms (Raymond Martin – n01748807)
_TODO: Raymond, add your features, Room schema and Room endpoints here._

---

## Bookings (Dayun Yu – n01761548)

### Features
- Create, view, update, cancel and delete room bookings
- Each booking is linked to a Room (`roomId` → Room), shown with room name, location and capacity (populate)
- Double-booking prevention: a confirmed booking can't overlap another confirmed booking in the same room
  - Back-to-back bookings are allowed (10:00–11:00 and 11:00–12:00)
  - Cancelled bookings don't block the room
- Bookings can't start in the past
- Filter bookings by room, student email or status
- Times are shown in local time and sent to the API in ISO format (fixes time zone shifting)
- Frontend shows the real API error message (e.g. "This room is already booked for that time")

### Booking Schema
| Field | Type | Rules |
|---|---|---|
| roomId | ObjectId (ref: Room) | required |
| studentName | String | required, 2–100 chars |
| studentEmail | String | required, valid email, lowercase |
| startTime | Date | required, not in the past (on create) |
| endTime | Date | required, must be after startTime |
| status | String | "confirmed" or "cancelled" (default: confirmed) |
| createdAt / updatedAt | Date | automatic (timestamps) |

### API Endpoints – `/api/bookings`
| Method | Endpoint | Description | Success |
|---|---|---|---|
| GET | `/api/bookings` | Get all bookings (optional `?roomId=`, `?studentEmail=`, `?status=`) | 200 |
| GET | `/api/bookings/:id` | Get one booking | 200 |
| POST | `/api/bookings` | Create a booking | 201 |
| PUT | `/api/bookings/:id` | Update or cancel a booking (`status: "cancelled"`) | 200 |
| DELETE | `/api/bookings/:id` | Delete a booking | 200 |

### Validation & Error Handling
| Case | Status |
|---|---|
| Missing fields, empty body, invalid email/date/status, end before start, start in the past | 400 |
| Invalid booking or room ID | 400 |
| Malformed JSON | 400 |
| Booking or room not found | 404 |
| Time overlaps another confirmed booking | 409 |

All errors return JSON: `{ "success": false, "message": "...", "errors": [...] }`

### Testing
`backend/scripts/testBookings.js` runs 30+ checks (CRUD, validation errors, overlap rules, filters).
Run with the server on: `node scripts/testBookings.js`

---

## Frontend (Ramone Mitchell-Mckoy – n01764982)
_TODO: Ramone, add your features here._
-Frontend User Interface/Navbar design(`global.css`)
-API implementation
-Page design for endpoints
---

## Team Contributions
| Member | Student ID | Responsible for |
|---|---|---|
| Raymond Martin | n01748807 | Phase 1 and 2 --- Node.js and Express backend setup, Room CRUD API, Room model validation, Room creation and update validation, Room deletion protection, centralized error handling, Room API tests, and final integration testing.|
| Dayun Yu | n01761548 | Booking model, Booking CRUD API, booking validation & overlap rules, booking tests, booking time zone fix |
| Ramone Mitchell-Mckoy | n01764982 |Frontend UI/UX design, API connection to backend

## Future Enhancements
- Student login (JWT) so students can only edit their own bookings
- Show free time slots for each room on a calendar
- Email confirmation when a booking is made or cancelled
