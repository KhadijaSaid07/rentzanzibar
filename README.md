# RentZanzibar

**Find it. Rent it. Manage it.**

A multilingual rental marketplace and management system connecting customers with verified property, vehicle, equipment, and other rental providers across Unguja and Pemba, Zanzibar.

## Project Architecture

```text
RentZanzibar/
├── backend/            # Django + Django REST Framework + PostgreSQL API
│   ├── config/         # Project settings, URLs, WSGI/ASGI
│   ├── apps/           # Modular Django applications (one per domain)
│   ├── media/          # User-uploaded images and documents (git-ignored)
│   └── manage.py
├── frontend/           # React + Vite + Tailwind CSS + Motion (Module 6+)
├── database/           # Seed data and schema documentation
├── docs/               # Technical and user documentation
└── screenshots/        # Application screenshots
```

## Technology Stack

- **Backend:** Python 3.12, Django, Django REST Framework, Simple JWT, Django Filter, django-cors-headers, drf-spectacular (Swagger/OpenAPI)
- **Database:** PostgreSQL (`rent_db`)
- **Frontend:** React.js, JavaScript, Tailwind CSS, React Router DOM, Axios, Motion for React, Lucide React

## Module 1 Setup (Backend & PostgreSQL)

### 1. Create the PostgreSQL Database

Ensure PostgreSQL is running and create the `rent_db` database:

```bash
sudo systemctl start postgresql
sudo -u postgres psql -c "CREATE DATABASE rent_db;"
```

### 2. Configure Environment Variables

Copy the example environment file and set your private database password:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and update `DB_USER`, `DB_PASSWORD`, and `DJANGO_SECRET_KEY`. Never commit `.env` to Git.

### 3. Install Backend Dependencies

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
```

### 4. Run Migrations and Create a Superuser

```bash
cd backend
.venv/bin/python manage.py migrate
.venv/bin/python manage.py createsuperuser
```

### 5. Run the Development Server

```bash
cd backend
.venv/bin/python manage.py runserver
```

- **Health Check:** `http://127.0.0.1:8000/api/v1/health/`
- **Swagger UI:** `http://127.0.0.1:8000/api/docs/`
- **OpenAPI Schema:** `http://127.0.0.1:8000/api/schema/`
- **Django Admin:** `http://127.0.0.1:8000/admin/`
