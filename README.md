# Slotify API

A beginner-friendly, in-memory slot-based booking system REST API built with Node.js and Express.js.

## Setup Steps

1. **Navigate to the project folder:**
   ```bash
   cd slotify
   ```
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Start the server:**
   - Production mode:
     ```bash
     npm start
     ```
   - Development mode (with auto-reload via nodemon):
     ```bash
     npm run dev
     ```
4. The server runs on `http://localhost:3000` by default (or `process.env.PORT` if set).

## Project Structure

```text
slotify/
├── index.js                          # Express app setup, middleware, root & error handlers
├── routes/
│   └── slotRoutes.js                 # Route definitions mapped to controller functions
├── controllers/
│   └── slotController.js             # Request validation and slot business logic
├── data/
│   └── slots.js                      # In-memory array of sample slots
├── middleware/
│   └── logger.js                     # Request logger ([timestamp] METHOD URL)
├── slotify.postman_collection.json   # Postman collection for all endpoints & error cases
├── package.json
├── .gitignore
└── README.md
```

## API Documentation

### 1. Welcome / Health Check
- **Endpoint:** `GET /`
- **Sample Request:**
  ```bash
  curl http://localhost:3000/
  ```
- **Response (`200 OK`):**
  ```json
  {
    "message": "Welcome to Slotify API",
    "version": "1.0.0"
  }
  ```

---

### 2. Get All Slots
- **Endpoint:** `GET /slots`
- **Sample Request:**
  ```bash
  curl http://localhost:3000/slots
  ```
- **Response (`200 OK`):**
  ```json
  [
    {
      "id": 1,
      "date": "2026-12-10",
      "time": "09:00",
      "duration": 30,
      "isBooked": false
    },
    {
      "id": 2,
      "date": "2026-12-10",
      "time": "10:00",
      "duration": 60,
      "isBooked": true
    }
  ]
  ```

---

### 3. Get Slot by ID
- **Endpoint:** `GET /slots/:id`
- **Sample Request:**
  ```bash
  curl http://localhost:3000/slots/1
  ```
- **Response (`200 OK`):**
  ```json
  {
    "id": 1,
    "date": "2026-12-10",
    "time": "09:00",
    "duration": 30,
    "isBooked": false
  }
  ```
- **Error Responses:**
  - `400 Bad Request` (non-numeric ID):
    ```json
    {
      "error": "Invalid slot ID. ID must be a positive number."
    }
    ```
  - `404 Not Found` (ID does not exist):
    ```json
    {
      "error": "Slot not found"
    }
    ```

---

### 4. Create a New Slot
- **Endpoint:** `POST /slots`
- **Required Body:** `date` (`YYYY-MM-DD`), `time` (`HH:MM`), `duration` (positive number in minutes)
- **Sample Request:**
  ```bash
  curl -X POST http://localhost:3000/slots \
    -H "Content-Type: application/json" \
    -d '{"date": "2026-12-15", "time": "16:00", "duration": 45}'
  ```
- **Response (`201 Created`):**
  ```json
  {
    "id": 7,
    "date": "2026-12-15",
    "time": "16:00",
    "duration": 45,
    "isBooked": false
  }
  ```
- **Error Responses (`400 Bad Request`):**
  - Missing fields or empty body:
    ```json
    {
      "error": "Missing required fields: date, time, and duration are all required."
    }
    ```
  - Duplicate date and time:
    ```json
    {
      "error": "A slot already exists for 2026-12-15 at 16:00."
    }
    ```

---

### 5. Delete a Slot
- **Endpoint:** `DELETE /slots/:id`
- **Sample Request:**
  ```bash
  curl -X DELETE http://localhost:3000/slots/1
  ```
- **Response (`200 OK`):**
  ```json
  {
    "message": "Slot deleted successfully",
    "slot": {
      "id": 1,
      "date": "2026-12-10",
      "time": "09:00",
      "duration": 30,
      "isBooked": false
    }
  }
  ```
- **Error Responses:**
  - `400 Bad Request` (non-numeric ID):
    ```json
    {
      "error": "Invalid slot ID. ID must be a positive number."
    }
    ```
  - `404 Not Found` (ID does not exist):
    ```json
    {
      "error": "Slot not found"
    }
    ```
