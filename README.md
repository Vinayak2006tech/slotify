# Slotify — Week 3 (Authentication & Protected Routes)

A persistent slot-based booking system built with Node.js, Express, MongoDB (Mongoose), JWT authentication, and a dark-theme glassmorphism Web UI.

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
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
   | Variable | Description | Example |
   | :--- | :--- | :--- |
   | `PORT` | Port the Express server listens on | `3000` |
   | `MONGO_URI` | MongoDB Atlas or local connection string | `mongodb+srv://user:pass@cluster.mongodb.net/slotify` |
   | `JWT_SECRET` | Long random secret used to sign JWTs | `your_long_random_secret_string` |
   | `JWT_EXPIRE` | Token expiration duration | `7d` |

4. **Start the server:**
   ```bash
   npm start
   # or for auto-reload:
   npm run dev
   ```
   Open `http://localhost:3000` in your browser to use the Web UI.

## Project Structure

```text
slotify/
├── config/
│   └── db.js                         # Mongoose connection helper
├── models/
│   ├── User.js                       # User schema with bcrypt password hashing
│   └── Slot.js                       # Slot schema with optional createdBy ref
├── controllers/
│   ├── authController.js             # Register, login, getMe, JWT helper
│   └── slotController.js             # Async CRUD handlers & validation
├── routes/
│   ├── auth.js                       # /auth routes
│   └── slotRoutes.js                 # /slots routes (GET public, write routes protected)
├── middleware/
│   ├── authMiddleware.js             # protect middleware (Bearer JWT verification)
│   ├── logger.js                     # Request logger ([timestamp] METHOD URL)
│   └── errorHandler.js               # Global JSON { message } error handler
├── public/
│   ├── index.html                    # Glassmorphism Web UI + Login/Register modal
│   ├── style.css                     # Dark theme, 3D tilt cards, auth styles
│   └── app.js                        # Vanilla JS Fetch API client with JWT storage
├── index.js                          # Express entrypoint
├── .env.example                      # Environment variable template
├── .gitignore                        # Excludes .env and node_modules
├── slotify.postman_collection.json   # Postman collection for Auth & Slot routes
└── README.md
```

## Authentication Endpoints

| Method | Endpoint | Auth | Description | Success | Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register user & return JWT | `201` | `400`, `409` |
| `POST` | `/auth/login` | Public | Login & return JWT | `200` | `400`, `401` |
| `GET` | `/auth/me` | Bearer JWT | Get logged-in user profile | `200` | `401` |

### Auth Sample Requests & Responses

- **Register (`POST /auth/register`):**
  ```bash
  curl -X POST http://localhost:3000/auth/register \
    -H "Content-Type: application/json" \
    -d '{"name":"Alex","email":"alex@example.com","password":"password123"}'
  ```
  Response (`201 Created`):
  ```json
  {
    "user": {
      "id": "675e2b3c4d5e6f7a8b9c0d1e",
      "name": "Alex",
      "email": "alex@example.com"
    },
    "token": "<JWT_TOKEN>"
  }
  ```

- **Login (`POST /auth/login`):**
  ```bash
  curl -X POST http://localhost:3000/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"alex@example.com","password":"password123"}'
  ```
  Response (`200 OK`):
  ```json
  {
    "user": {
      "id": "675e2b3c4d5e6f7a8b9c0d1e",
      "name": "Alex",
      "email": "alex@example.com"
    },
    "token": "<JWT_TOKEN>"
  }
  ```

- **Current User (`GET /auth/me`):**
  ```bash
  curl http://localhost:3000/auth/me \
    -H "Authorization: Bearer <JWT_TOKEN>"
  ```

## Slot Endpoints

| Method | Endpoint | Auth | Description | Success | Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/slots` | Public | List all slots sorted by date & time | `200` | `500` |
| `GET` | `/slots/:id` | Public | Get a single slot by ObjectId | `200` | `400`, `404` |
| `POST` | `/slots` | Bearer JWT | Create a new slot | `201` | `400`, `401` |
| `PUT` | `/slots/:id` | Bearer JWT | Update slot fields or booking status | `200` | `400`, `401`, `404` |
| `DELETE` | `/slots/:id` | Bearer JWT | Delete a slot by ObjectId | `200` | `400`, `401`, `404` |

## Using the Bearer Token in Postman

1. Import `slotify.postman_collection.json` into Postman.
2. Run **Register** or **Login** and copy the `token` value from the JSON response.
3. Open the collection's **Variables** tab and paste the token into the `token` variable (or set **Authorization → Type: Bearer Token** on a request and paste `{{token}}`).
4. Protected requests (`GET /auth/me`, `POST /slots`, `PUT /slots/:id`, `DELETE /slots/:id`) will automatically send `Authorization: Bearer {{token}}`.
