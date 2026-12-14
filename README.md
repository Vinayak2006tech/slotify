# Slotify — Week 2 (MongoDB + Mongoose + Web UI)

A persistent slot-based booking system built with Node.js, Express, MongoDB (Mongoose), and a modern dark-theme glassmorphism Web UI.

## Setup Steps

1. **Navigate to the project folder:**
   ```bash
   cd slotify
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your MongoDB connection string:
   ```bash
   cp .env.example .env
   ```
   | Variable | Description | Example |
   | :--- | :--- | :--- |
   | `PORT` | Port the Express server listens on | `3000` |
   | `MONGO_URI` | MongoDB Atlas or local connection string | `mongodb+srv://user:pass@cluster.mongodb.net/slotify` |

4. **Start the server:**
   - Production mode:
     ```bash
     npm start
     ```
   - Development mode (with auto-reload via nodemon):
     ```bash
     npm run dev
     ```
   The server connects to MongoDB first (`MongoDB connected: <host>`), then serves both the API and the Web UI at `http://localhost:3000`.

## Project Structure

```text
slotify/
├── config/
│   └── db.js                         # Mongoose connection helper
├── models/
│   └── Slot.js                       # Mongoose Slot schema & model
├── controllers/
│   └── slotController.js             # Async CRUD handlers & validation
├── routes/
│   └── slotRoutes.js                 # /slots REST route mappings
├── middleware/
│   ├── logger.js                     # Request logger ([timestamp] METHOD URL)
│   └── errorHandler.js               # Global JSON { message } error handler
├── public/
│   ├── index.html                    # Glassmorphism Web UI
│   ├── style.css                     # Dark theme, 3D tilt cards, animations
│   └── app.js                        # Vanilla JS Fetch API client
├── index.js                          # Express entrypoint
├── .env.example                      # Environment variable template
├── .gitignore                        # Excludes .env and node_modules
├── slotify.postman_collection.json   # Postman collection for all 5 CRUD routes
└── README.md
```

## API Endpoints

| Method | Endpoint | Description | Success | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api` | API health / welcome message | `200` | — |
| `GET` | `/slots` | List all slots sorted by date & time | `200` | `500` |
| `GET` | `/slots/:id` | Get a single slot by ObjectId | `200` | `400`, `404` |
| `POST` | `/slots` | Create a new slot | `201` | `400` |
| `PUT` | `/slots/:id` | Update slot fields or booking status | `200` | `400`, `404` |
| `DELETE` | `/slots/:id` | Delete a slot by ObjectId | `200` | `400`, `404` |

### Sample Requests & Responses

- **Create a Slot (`POST /slots`):**
  ```bash
  curl -X POST http://localhost:3000/slots \
    -H "Content-Type: application/json" \
    -d '{"date":"2026-12-20","time":"10:00","duration":30}'
  ```
  Response (`201 Created`):
  ```json
  {
    "_id": "675d1a2b3c4d5e6f7a8b9c0d",
    "date": "2026-12-20",
    "time": "10:00",
    "duration": 30,
    "isBooked": false,
    "createdAt": "2026-12-14T16:58:00.000Z"
  }
  ```

- **Update a Slot (`PUT /slots/:id`):**
  ```bash
  curl -X PUT http://localhost:3000/slots/675d1a2b3c4d5e6f7a8b9c0d \
    -H "Content-Type: application/json" \
    -d '{"isBooked":true,"duration":45}'
  ```
  Response (`200 OK`):
  ```json
  {
    "_id": "675d1a2b3c4d5e6f7a8b9c0d",
    "date": "2026-12-20",
    "time": "10:00",
    "duration": 45,
    "isBooked": true,
    "createdAt": "2026-12-14T16:58:00.000Z"
  }
  ```

- **Delete a Slot (`DELETE /slots/:id`):**
  ```bash
  curl -X DELETE http://localhost:3000/slots/675d1a2b3c4d5e6f7a8b9c0d
  ```
  Response (`200 OK`):
  ```json
  {
    "message": "Slot deleted successfully",
    "slot": {
      "_id": "675d1a2b3c4d5e6f7a8b9c0d",
      "date": "2026-12-20",
      "time": "10:00",
      "duration": 45,
      "isBooked": true
    }
  }
  ```

## UI Screenshots

> Open `http://localhost:3000` in your browser to view the Slotify Web UI:
> - **Dashboard & Stats Bar:** Live Total, Available, and Booked counters.
> - **Create Slot Form:** Date picker, time picker, duration input, and inline validation.
> - **3D Glassmorphism Slot Cards:** Status badges, one-click Booked/Available toggle, Edit modal, and Delete confirmation modal.
