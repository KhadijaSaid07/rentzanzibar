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
│   │   ├── listings/   # Rental assets, photos, favourites, and listing approval
│   │   ├── bookings/   # Availability checks, bookings, and status history
│   │   ├── payments/   # Manual/online payment verification, deposits, refunds, commissions
│   │   ├── staff/      # Owner business staff accounts & granular permissions
│   │   ├── maintenance/# Asset maintenance (auto-blocking dates), expenses & financial KPIs
│   │   ├── reviews/    # Verified booking reviews and customer/provider complaints
│   │   ├── reports/    # Real-time platform reports and CSV/Excel exports
│   │   ├── audit_logs/ # Platform activity logs with date-range filters
│   │   └── notifications/ # In-app notifications and public Contact Us inbox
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

### Module 7 - Availability & Booking Management
- Unified `Booking`, `AvailabilityBlock`, and `BookingStatusHistory` models supporting both individual and quantity-based assets.
- Public real-time availability & pricing quote endpoint (`/api/v1/bookings/check-availability/`).
- Pending booking requests do not block dates; confirming bookings uses database transactions and `select_for_update()` locking to prevent double-booking and overbooking.
- Maintenance and owner manual availability blocks (`/api/v1/bookings/availability-blocks/`).
- Connected `RentalDetailsPage.jsx` Rent Now panel directly to live availability checks and booking submission.

### Module 8 - Payments, Deposits, Commissions & Admin Operations
- `Payment`, `SecurityDeposit`, and `Refund` models keeping refundable security deposits strictly separate from rental income and calculating platform commission (10%) on rental income only.
- Manual payment submissions remain `pending_verification` until an administrator verifies them (confirming the booking with row-level locking and holding the deposit separately).
- Full `ActivityLog` (filterable by today, week, month, year, or custom range) and `Notification` + `ContactMessage` inbox (with clear one, clear selected, or clear all).
- Dedicated Admin Dashboard with unified Users & Providers hub (add/approve/suspend providers, pending verifications), Listing Approval, Payment Verification, Notifications, Contact Inbox, Activity Logs, and Admin Profile/Password management.

### Module 9 - Owner Dashboard & Staff Management
- `BusinessStaff` model with 8 owner-controlled granular permissions strictly isolated to the owning provider's business (`/api/v1/staff/`).
- `MaintenanceRecord` (auto-creates maintenance `AvailabilityBlock` dates) and `BusinessExpense` tracking (`/api/v1/owner/maintenance/`, `/api/v1/owner/expenses/`).
- Real-time financial summary (`/api/v1/owner/summary/`) computing rental income, expenses, maintenance costs, held deposits (kept separate), and estimated net profit.
- Dedicated Provider Portal (`/provider-dashboard`) with live asset registration, booking approval/handover/return, expenses, maintenance, staff permissions, notifications, and profile management.

### Modules 10 & 11 - Reviews, Complaints, Reports & CSV Exports
- Verified customer `Review` model (linked to completed bookings only, no invented ratings) and `Complaint` tracking (`/api/v1/reviews/`, `/api/v1/complaints/`).
- Real-time Admin Platform Reports (`/api/v1/reports/admin-summary/`) showing regional and category performance, verified payments, and platform commissions.
- Role-scoped CSV/Excel booking exports (`/api/v1/reports/export/bookings/`) wired directly into the Admin Dashboard Reports tab.
- WhatsApp (`+255 675788310`) and direct phone support wired into Footer and Contact Us.

### Module 12 - Bridal Category, Multi-Image Asset Editor, Security & Deployment
- Added 6th main category: **Bridal, Attire & Wedding Decor** (Bridal Gown, Traditional Wedding Attire, Groom Suit, Wedding Stage Decoration, Bridal Accessories).
- Providers can upload **one or more photographs** on asset creation and use the full **Edit Asset** modal to modify every detail and add/remove listing photos.
- Added [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) covering security review, production Gunicorn/Nginx deployment, PostgreSQL backup/restore, and full automated test verification.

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
