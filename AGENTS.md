# Project Context — EarthBnB

## Overview

EarthBnB is a full-stack Airbnb-style property rental platform built as a team project (SDEV 2451).

- **Backend (`booking_project_backend/`):** Django 6.0.5, Django REST Framework, Simple JWT, `django-cors-headers`, `django-filter`, SQLite (`db.sqlite3`).
- **Frontend (`booking_project_frontend/`):** React 19, Vite 7, Tailwind CSS v4, DaisyUI, React Router, TanStack Query.
- **Seed Data (`data/`):** `properties.csv` (50 properties) and `bookings.csv` (40 bookings).
- **Docs & Tracking:** `README.md` (full assignment spec), `booking_project_backend/README.md` (API contract), `todo.md` (task checklist), `DOCUMENTATION.md` (team setup docs), and `prompts/prompts-byrnes.md` (AI prompt log).

## Core Requirements (from `README.md`)

- **Required Feature Order:** (1) Guest Search Feature (frontend + backend), (2) Host Property Management (frontend + backend), then remaining features.
- **Auth (`/api/v1/auth/`):** `POST login/` (JWT access + refresh), `POST token/refresh/`, `GET me/` (`id`, `username`, `email`, `role`), and optional `POST register/` challenge.
- **Properties (`/api/v1/properties/`):**
  - `PropertyViewSet` using `ReadOnlyPropertySerializer` for reads and `CreateUpdatePropertySerializer` for writes.
  - Permissions: `list` is public (published properties); `retrieve` requires authentication; `create`/`PATCH`/`DELETE` require `IsHostUser` + owner check.
  - 10 results per page pagination.
  - `django-filter` support: `city`, `country`, `property_type`, `status`, `min_price`, `max_price`, `bedrooms`, `max_guests`, `amenities` (AND logic), `host`.
  - Case-insensitive `search` across `title`, `description`, `city`, `country`.
  - Availability filter (`check_in`, `check_out`) excluding properties with overlapping `pending` or `confirmed` bookings.
  - Custom host actions: `GET host_properties/` (paginated, filterable by `status`) and `GET host_stats/` (`total_listings`, `bookings_last_30_days`, `earnings_last_30_days`).
- **Bookings (`/api/v1/bookings/`):**
  - `BookingViewSet` (`GET`, `POST`) requiring authentication and scoped to `guest=request.user`.
  - `BookingSerializer` validates `check_out_date > check_in_date`, `num_guests <= property.max_guests`, and no overlapping `pending`/`confirmed` bookings; computes `nightly_rate`, `num_nights`, `subtotal`, `total_price`.
- **Frontend Routes:** `/` (`HomePage`), `/login` (`LoginPage`), `/properties/:id` (`PropertyDetailsPage`, protected), `/hosts/:id` (`HostDetailsPage`, protected + host role), `/listings/add` (`AddListingPage`, protected + host role), plus optional `/register`.
- **Testing & Quality:** Backend test suite with 80%+ coverage (`test_property_viewset.py`, `test_property_search.py`, `test_booking_viewset.py`, `test_auth.py`, `test_host_viewset.py`), Vitest + React Testing Library frontend tests, PEP 8 / ESLint compliance, and setup docs in `DOCUMENTATION.md`.
- **Optional Bonus Challenges (+5 pts each):** Map view, Favorites/Wishlist, Guest "My Bookings" page, Host "Edit Property" page, extra search filters, Cloud deployment, Registration flow, Property Photos upload/gallery, or a custom feature.

## Repository Structure

- `booking_project_backend/core/` — `UserProfile` (`AUTH_USER_MODEL = "core.UserProfile"`), auth URLs/views, `IsHostUser` (`core/permissions.py`), `UserSerializer`.
- `booking_project_backend/booking_app/` — Models (`Amenity`, `Property`, `PropertyAmenity`, `Booking`), serializers, filters, viewsets, admin registration, management commands (`load_properties`, `load_bookings`), and tests.
- `booking_project_backend/booking_project_backend/` — `settings.py` and root `urls.py`.
- `booking_project_frontend/src/` — `api/` (`client.js`, `auth.js`, `properties.js`, `bookings.js`, `hosts.js`), `contexts/`, `hooks/`, `components/`, `pages/`, `App.jsx`.

## Environment & Commands (Windows PowerShell)

- **Backend virtual environment:** `booking_project_backend\.venv\Scripts\Activate.ps1`
- **Verify Django config:** `python booking_project_backend/manage.py check`
- **Run migrations:** `python booking_project_backend/manage.py makemigrations` then `python booking_project_backend/manage.py migrate`
- **Run backend server:** `python booking_project_backend/manage.py runserver`
- **Run backend tests:** `python booking_project_backend/manage.py test`
- **Run frontend dev server / lint:** `npm run dev` / `npm run lint` (inside `booking_project_frontend/`)

## Git & Team Workflow

- Never commit directly to `main`. Always work on a feature branch named after the GitHub issue (e.g., `<issue-number>-<short-description>`).
- Keep commits and PRs scoped strictly to the current issue.
- Use this PR template:
  - **PR Title:** `<Action> <short description> (#<issue-number>)`
  - **Sections:** `## Summary` (with `Closes #<issue-number>`), `## Changes` (bulleted by file path), `## Verification`, and `## Notes` (optional).

## Working Preferences

- Before editing any files, explain your plan in plain language and list the exact files you plan to create or modify, then wait for approval unless explicitly asked to apply changes directly.
- Keep changes strictly scoped to the current issue:
  - Do not implement other issues or extra features that were not requested.
  - Do not add new packages/dependencies or edit unrelated files without asking first.
  - Reuse existing code, serializers, permissions, and helpers where possible.
- If anything the current issue depends on is missing from my branch, stop and tell me before writing workarounds.
- Explain what code does in plain language, especially for new Django/DRF or React patterns.
- After edits are approved and applied, tell me how to test and verify the change (I use Postman for CRUD/API testing).
- When writing documentation and pull requests use plain language.
