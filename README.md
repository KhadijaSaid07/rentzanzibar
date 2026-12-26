# RentZanzibar

**Find it. Rent it. Manage it.**

A multi-category rental marketplace and management system connecting customers with verified individuals and businesses offering rental services across Unguja and Pemba, Zanzibar.

## Project Structure

```text
RentZanzibar/
├── backend/            # Django + DRF + PostgreSQL REST API
│   ├── config/         # Project settings, URLs, WSGI/ASGI
│   ├── apps/
│   │   ├── core/       # Health check endpoint
│   │   ├── accounts/   # Custom User model, roles, JWT auth, user management
│   │   ├── locations/  # Zanzibar Island -> Region -> District -> Shehia
│   │   ├── categories/ # 5 rental categories and asset types
│   │   ├── providers/  # Provider registration and admin verification
│   │   └── listings/   # Rental assets, photos, favourites, and listing approval
│   ├── media/          # Uploaded files (ignored by Git)
│   └── manage.py
├── frontend/           # React + Vite + Tailwind CSS + Motion public marketplace
│   ├── public/         # Original SVG RentZanzibar logo, icon, and favicon
│   └── src/            # Components, pages, contexts, services, styles
├── database/           # Seed data and schema documentation
├── docs/               # Project documentation
└── screenshots/        # Application screenshots
```

## Tech Stack

- **Backend:** Python 3.12, Django 5.2, Django REST Framework, Simple JWT, Django Filter, django-cors-headers, drf-spectacular (Swagger UI)
- **Database:** PostgreSQL (`rent_db`)
- **Frontend:** React.js, JavaScript, Tailwind CSS, React Router DOM, Axios, Motion for React, Lucide React

## Setup Instructions

### 1. PostgreSQL Database (`rent_db`)

Make sure PostgreSQL is running, create the database, and set your local password:

```bash
sudo systemctl start postgresql
sudo -u postgres psql -c "CREATE DATABASE rent_db;"
```

If your `postgres` user does not have a password yet, set one privately in `psql`:

```bash
sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'your_private_password';"
```

### 2. Environment Variables

Copy the example file and add your private database password:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set `DB_USER`, `DB_PASSWORD`, and `DJANGO_SECRET_KEY`. Never commit `.env` to Git.

### 3. Virtual Environment & Dependencies

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
```

### 4. Migrations, Seed Data & Superuser

```bash
cd backend
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_zanzibar_reference_data
.venv/bin/python manage.py createsuperuser
```

### 5. Run the Backend Server

```bash
cd backend
.venv/bin/python manage.py runserver
```

- **Swagger UI:** `http://127.0.0.1:8000/api/docs/`
- **Health Check:** `http://127.0.0.1:8000/api/v1/health/`
- **Django Admin:** `http://127.0.0.1:8000/admin/`

### 6. Run the Frontend Development Server

```bash
cd frontend
npm install
npm run dev
```

- **Public Marketplace:** `http://127.0.0.1:5173/` (Vite proxies `/api` and `/media` to Django on port `8000`)

## Completed Modules

### Module 1 — Project Setup & PostgreSQL Connection
- Django project configured with PostgreSQL (`rent_db`), `.env` support, CORS, and Swagger UI (`drf-spectacular`).
- `GET /api/v1/health/` verifies live database connectivity.

### Module 2 — Authentication & User Roles
- Custom `User` model using email login and 5 roles: `super_admin`, `admin`, `provider`, `staff`, `customer`.
- JWT login, token refresh, and token-blacklisted logout (`/api/v1/auth/register/`, `/login/`, `/token/refresh/`, `/logout/`, `/me/`, `/change-password/`).
- Role-based backend permissions and admin user management (`/api/v1/users/`, `/api/v1/users/create-admin/`).

### Module 3 — Zanzibar Locations & Rental Categories
- Dependent location hierarchy: `Island -> Region -> District -> Shehia` covering Unguja and Pemba (`/api/v1/locations/islands/`, `/regions/`, `/districts/`, `/shehias/`).
- Five main rental categories and reusable `AssetType` records supporting both `individual` and `quantity` tracking (`/api/v1/categories/`, `/api/v1/asset-types/`).
- Management command `seed_zanzibar_reference_data` loads official Zanzibar islands, 5 regions, 11 districts, shehias, and all 5 rental categories.

### Module 4 — Provider Registration & Verification
- Supports both `individual` and `business` providers with dependent Zanzibar location validation.
- Private document uploads (`PDF`, `JPG`, `PNG`, `WEBP`, max 5 MB) restricted to the owning provider and administrators.
- Admin verification workflow (`approved`, `rejected`, `correction_required`, `suspended`) recording reviewer, timestamp, and decision reason.
- Only approved providers appear on `/api/v1/providers/public/`, and private addresses/documents are never exposed publicly.

### Module 5 — Asset Registration & Listing Approval
- Reusable `Asset`, `AssetImage`, `AssetFeature`, and `Favourite` models supporting all 5 rental categories and both individual and quantity-based inventory.
- Only approved providers can create/manage assets (`/api/v1/listings/my/`).
- Separate administrator moderation (`/api/v1/listings/admin/{id}/decision/`) required before listings appear publicly; major edits to approved listings automatically trigger reapproval.
- Public marketplace browsing, filtering, side-by-side comparison, and related rentals (`/api/v1/listings/`, `/compare/`, `/{id}/related/`) work without login and hide private addresses.

### Module 6 — Public Marketplace & Frontend Foundation
- React + Vite + Tailwind CSS + Motion frontend styled with the Zanzibar colour palette (`#183B3A`, `#D8B990`, `#F8F6F1`, `#C96D4B`, `#303438`).
- Original geometric SVG RentZanzibar logo (`rentzanzibar-logo.svg`, `rentzanzibar-icon.svg`, `favicon.svg`).
- All 13 public pages wired to the live Django REST API (Home, Explore with dependent Zanzibar location filters, Category Details, Rental Details with login-preserving Rent Now flow, Compare Rentals, Become a Provider, Login, Register, About, How It Works, Contact, Privacy, Terms).
- English, Kiswahili, and Arabic (RTL) language switcher built into the navigation bar.

## Running Automated Tests

With PostgreSQL configured:

```bash
cd backend
.venv/bin/python manage.py test
```

Offline unit tests (without active PostgreSQL):

```bash
cd backend
.venv/bin/python manage.py test --settings=config.test_settings
```
