# EarthBnB Documentation

## Project Overview

EarthBnB is a property rental application with a Django REST Framework backend (`booking_project_backend/`) and a React frontend (`booking_project_frontend/`).

- **Guests** can search and filter published properties by location, price, type, bedrooms, guest count, amenities, and date availability, view property details, and create bookings.
- **Hosts** can create, update, and delete listings, change listing statuses (`draft`, `published`, `paused`, `archived`), and view listing counts, 30-day bookings, and 30-day earnings.

## Technology Stack

### Backend (`booking_project_backend/`)

- Python 3
- Django 6
- Django REST Framework (DRF)
- Simple JWT (`djangorestframework-simplejwt`)
- `django-filter`
- `django-cors-headers`
- SQLite

### Frontend (`booking_project_frontend/`)

- React 19
- Vite 7
- TanStack Query
- React Router
- Tailwind CSS v4 and DaisyUI

## Prerequisites

- Python 3
- Node.js and npm

## Running the Backend

1. Open a terminal and move into the backend directory:

   ```bash
   cd booking_project_backend
   ```

2. Create a virtual environment:

   ```bash
   python -m venv .venv
   ```

3. Activate the virtual environment:
   - **Windows (PowerShell):**
     ```powershell
     .\.venv\Scripts\Activate.ps1
     ```
   - **Windows (Command Prompt):**
     ```cmd
     .venv\Scripts\activate.bat
     ```
   - **macOS / Linux:**
     ```bash
     source .venv/bin/activate
     ```

4. Install Python dependencies:

   ```bash
   pip install -r requirements.txt
   ```

5. Copy `.env.example` to `.env` and update `SECRET_KEY` (or other values) as needed (see [Environment Variables](#environment-variables)):
   - **Windows (PowerShell):**
     ```powershell
     Copy-Item .env.example .env
     ```
   - **Windows (Command Prompt):**
     ```cmd
     copy .env.example .env
     ```
   - **macOS / Linux:**
     ```bash
     cp .env.example .env
     ```

6. Run database migrations (creates `db.sqlite3`):

   ```bash
   python manage.py migrate
   ```

7. Create a superuser account (used for Django admin and default property ownership when loading sample data):

   ```bash
   python manage.py createsuperuser
   ```

8. Start the development server:

   ```bash
   python manage.py runserver
   ```

   The server runs at `http://localhost:8000` by default:
   - API base URL: `http://localhost:8000/api/v1/`
   - Django admin: `http://localhost:8000/admin/`

### Loading Sample Data (Optional)

Run these commands from `booking_project_backend/` with the virtual environment active.

Load properties from `data/properties.csv`:

```bash
python manage.py load_properties ../data/properties.csv
```

Properties are assigned to the first superuser by default. Pass `--host` to assign them to another existing user:

```bash
python manage.py load_properties ../data/properties.csv --host <username>
```

Load bookings from `data/bookings.csv` (requires an existing user via `--guest`):

```bash
python manage.py load_bookings ../data/bookings.csv --guest <username>
```

## Frontend Setup and Running the Frontend

1. Open a second terminal and move into the frontend directory:

   ```bash
   cd booking_project_frontend
   ```

2. Install Node.js dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and update `VITE_API_URL` if needed (see [Environment Variables](#environment-variables)):
   - **Windows (PowerShell):**
     ```powershell
     Copy-Item .env.example .env
     ```
   - **Windows (Command Prompt):**
     ```cmd
     copy .env.example .env
     ```
   - **macOS / Linux:**
     ```bash
     cp .env.example .env
     ```

4. Start the Vite development server:

   ```bash
   npm run dev
   ```

   The frontend runs at `http://localhost:5173` by default.

### Frontend Details

- The API client (`src/api/client.js`) reads `VITE_API_URL`, attaches the JWT access token from `localStorage` as a `Bearer` header, and refreshes expired tokens on `401` responses.
- Keep the backend server running at the URL configured in `VITE_API_URL` while using the frontend.
- Additional npm scripts:
  - `npm run test:run` — runs frontend tests
  - `npm run lint` — runs ESLint
  - `npm run build` — creates a production build in `dist/`
  - `npm run preview` — previews the production build locally

## Environment Variables

Both the backend and frontend include a `.env.example` file. Copy `.env.example` to `.env` in each directory and change the values (such as `SECRET_KEY`) if needed. Do not commit `.env` files to version control.

### Backend (`booking_project_backend/.env`)

Copy `booking_project_backend/.env.example` to `booking_project_backend/.env` and update `SECRET_KEY` or other settings if needed.

| Variable        | Required | Example               | Description                                                               |
| --------------- | -------- | --------------------- | ------------------------------------------------------------------------- |
| `SECRET_KEY`    | Yes      | `your-secret-key`     | Django cryptographic signing key.                                         |
| `DEBUG`         | No       | `True`                | Enables Django debug mode (`True` for development, `False` for production). |
| `ALLOWED_HOSTS` | No       | `localhost,127.0.0.1` | Comma-separated list of hostnames Django will serve.                      |

Example `booking_project_backend/.env`:

```env
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
```

### Frontend (`booking_project_frontend/.env`)

Copy `booking_project_frontend/.env.example` to `booking_project_frontend/.env` and update `VITE_API_URL` if needed.

| Variable       | Required | Default                        | Description                                                      |
| -------------- | -------- | ------------------------------ | ---------------------------------------------------------------- |
| `VITE_API_URL` | No       | `http://localhost:8000/api/v1` | Base URL for backend API requests (read in `src/api/client.js`). |

Example `booking_project_frontend/.env`:

```env
VITE_API_URL=http://localhost:8000/api/v1
```

Restart `npm run dev` after editing `.env` so Vite loads the updated values.

## API Documentation

All API endpoints are prefixed with `/api/v1/`. Protected endpoints require a JWT access token in the `Authorization` header:

```http
Authorization: Bearer <access_token>
```

### Authentication Endpoints (`/api/v1/auth/`)

| Method | Endpoint                      | Description                        | Auth Required |
| ------ | ----------------------------- | ---------------------------------- | ------------- |
| POST   | `/api/v1/auth/register/`      | Register a new guest or host       | No            |
| POST   | `/api/v1/auth/login/`         | Obtain JWT access and refresh tokens | No          |
| POST   | `/api/v1/auth/token/refresh/` | Refresh an expired access token    | No            |
| GET    | `/api/v1/auth/me/`            | Return the authenticated user's profile | Yes      |

Login request body:

```json
{
  "username": "string",
  "password": "string"
}
```

Login response body:

```json
{
  "access": "<jwt_access_token>",
  "refresh": "<jwt_refresh_token>"
}
```

Token refresh request body:

```json
{
  "refresh": "<jwt_refresh_token>"
}
```

Me response body:

```json
{
  "id": 1,
  "username": "string",
  "email": "string",
  "role": "guest | host"
}
```

### Property Endpoints (`/api/v1/properties/`)

| Method | Endpoint                                | Description                                   | Auth Required    |
| ------ | --------------------------------------- | --------------------------------------------- | ---------------- |
| GET    | `/api/v1/properties/`                   | List published properties (paginated, 10/page) | No              |
| POST   | `/api/v1/properties/`                   | Create a property listing                     | Yes (Host)       |
| GET    | `/api/v1/properties/{id}/`              | Retrieve a single property                    | Yes              |
| PATCH  | `/api/v1/properties/{id}/`              | Partially update a property                   | Yes (Owner Host) |
| DELETE | `/api/v1/properties/{id}/`              | Delete a property                             | Yes (Owner Host) |
| GET    | `/api/v1/properties/host_properties/`   | List the authenticated host's properties      | Yes (Host)       |
| GET    | `/api/v1/properties/host_stats/`        | Return statistics for the authenticated host  | Yes (Host)       |

#### Property Filter Parameters (`GET /api/v1/properties/`)

| Parameter       | Type                 | Description                                                                        |
| --------------- | -------------------- | ---------------------------------------------------------------------------------- |
| `search`        | string               | Case-insensitive search across `title`, `description`, `city`, and `country`       |
| `city`          | string               | Case-insensitive partial match on city                                             |
| `country`       | string               | Case-insensitive partial match on country                                          |
| `property_type` | string               | `apartment`, `house`, `villa`, `condo`, `townhouse`, `cottage`, `studio`, `room`, `other` |
| `status`        | string               | `published`, `draft`, `paused`, `archived`                                         |
| `min_price`     | decimal              | Minimum `price_per_night` (`>=`)                                                   |
| `max_price`     | decimal              | Maximum `price_per_night` (`<=`)                                                   |
| `bedrooms`      | integer              | Minimum number of bedrooms (`>=`)                                                  |
| `max_guests`    | integer              | Minimum guest capacity (`>=`)                                                      |
| `amenities`     | integer              | Amenity ID; repeat parameter for AND logic (property must have all listed amenities) |
| `host`          | integer              | Host user ID                                                                       |
| `check_in`      | date (`YYYY-MM-DD`)  | Availability start date (must be paired with `check_out`; excludes overlapping `pending`/`confirmed` bookings — see [Booking Overlap Definition](#booking-overlap-definition)) |
| `check_out`     | date (`YYYY-MM-DD`)  | Availability end date (must be after `check_in`)                                   |
| `page`          | integer              | Page number (10 results per page)                                                  |

#### Host Properties Filter Parameters (`GET /api/v1/properties/host_properties/`)

| Parameter | Type    | Description                                                    |
| --------- | ------- | -------------------------------------------------------------- |
| `status`  | string  | Filter by `published`, `draft`, `paused`, or `archived`        |
| `page`    | integer | Page number (10 results per page)                              |

#### Create / Update Property Request Body

```json
{
  "title": "string",
  "description": "string",
  "property_type": "apartment | house | villa | condo | townhouse | cottage | studio | room | other",
  "address": "string",
  "city": "string",
  "state_province": "string",
  "postal_code": "string",
  "country": "string",
  "bedrooms": 1,
  "bathrooms": 1.0,
  "max_guests": 2,
  "price_per_night": "99.99",
  "status": "draft | published | paused | archived",
  "amenities": [1, 2]
}
```

#### Host Stats Response Body (`GET /api/v1/properties/host_stats/`)

```json
{
  "total_listings": 5,
  "bookings_last_30_days": 3,
  "earnings_last_30_days": "749.97"
}
```

### Booking Endpoints (`/api/v1/bookings/`)

| Method | Endpoint            | Description                               | Auth Required |
| ------ | ------------------- | ----------------------------------------- | ------------- |
| GET    | `/api/v1/bookings/` | List bookings for the authenticated user  | Yes           |
| POST   | `/api/v1/bookings/` | Create a booking for a property           | Yes           |

Create booking request body:

```json
{
  "property": 1,
  "check_in_date": "YYYY-MM-DD",
  "check_out_date": "YYYY-MM-DD",
  "num_guests": 2
}
```

Booking response body:

```json
{
  "id": 1,
  "property": 1,
  "guest": 1,
  "check_in_date": "YYYY-MM-DD",
  "check_out_date": "YYYY-MM-DD",
  "num_guests": 2,
  "status": "pending | confirmed | cancelled | completed",
  "nightly_rate": "99.99",
  "num_nights": 3,
  "subtotal": "299.97",
  "total_price": "299.97",
  "created_at": "ISO 8601 datetime"
}
```

Validation rules on `POST /api/v1/bookings/`:
- `check_out_date` must be after `check_in_date`.
- `num_guests` must not exceed the property's `max_guests`.
- Requested dates must not overlap with an existing `pending` or `confirmed` booking for the same property (see [Booking Overlap Definition](#booking-overlap-definition)).

### Amenity Endpoints (`/api/v1/amenities/`)

| Method | Endpoint                 | Description                                  | Auth Required |
| ------ | ------------------------ | -------------------------------------------- | ------------- |
| GET    | `/api/v1/amenities/`     | List all available amenities sorted by name  | No            |
| GET    | `/api/v1/amenities/{id}/` | Retrieve a single amenity                   | No            |

List amenities response body:

```json
[
  {
    "id": 1,
    "name": "Air Conditioning",
    "description": ""
  },
  {
    "id": 2,
    "name": "Wi-Fi",
    "description": ""
  }
]
```

Additional endpoint notes are also available in [booking_project_backend/README.md](booking_project_backend/README.md).

### Booking Overlap Definition

Both the property availability filter (`GET /api/v1/properties/?check_in=...&check_out=...`) and booking creation (`POST /api/v1/bookings/`) use the same date overlap rules:

- **Valid date range:** `check_out` must be after `check_in` (same-day or reversed date ranges are rejected).
- **Overlap formula:** A requested date range conflicts with an existing booking on the same property when:
  - `requested_check_in <= existing_check_out` and `requested_check_out >= existing_check_in`
- **Inclusive boundaries (no same-day turnover):** Because the comparison uses `<=` and `>=`, touching dates count as a conflict. For example, if a property is booked from `2027-07-10` to `2027-07-15`, a new request ending on `2027-07-10` or starting on `2027-07-15` is treated as overlapping and is not allowed. The next available check-in date is `2027-07-16`.
- **Conflicting statuses:** Only `pending` and `confirmed` bookings count as conflicts.
- **Non-conflicting statuses:** `cancelled` and `completed` bookings do not conflict and do not block availability or new bookings.

## Registration Verification

Start both the backend and frontend servers before testing.

### Postman

1. Send a POST request to `http://localhost:8000/api/v1/auth/register/` with the following request body:

   ```json
   {
     "username": "new_guest",
     "email": "new_guest@example.com",
     "password": "StrongRegPass123!",
     "role": "guest"
   }
   ```

2. Verify that registration returns `201 Created` without the password in the response.
3. Repeat with a unique username and email using the `host` role.
4. Test duplicate usernames, duplicate emails, missing fields, invalid emails, weak passwords, and unsupported roles. Verify that they return `400 Bad Request`.
5. Send a POST request to `/api/v1/auth/login/` using the registered username and password. Verify that access and refresh tokens are returned.

### Browser

1. Open `http://localhost:5173/` while signed out.
2. Select Register from the navigation bar or login page.
3. Enter valid registration details and select Guest.
4. Submit the form and verify that it redirects to the login page.
5. Sign in with the newly registered account.
6. Sign out and repeat using the Host role with a unique username and email.
7. Test duplicate or invalid registration details and verify that validation errors are displayed.

See [booking_project_backend/README.md](booking_project_backend/README.md) for the registration request, response, and validation rules.

## Running the Test Suite

### Backend Tests

From `booking_project_backend/` with the virtual environment active:

```bash
python manage.py test
```

To run with a coverage report (requires `coverage` installed in the virtual environment):

```bash
coverage run manage.py test
coverage report
```

### Frontend Tests

Run frontend tests from `booking_project_frontend/` with `npm run test:run`:

```bash
npm run test:run
```

To run ESLint from `booking_project_frontend/`:

```bash
npm run lint
```

