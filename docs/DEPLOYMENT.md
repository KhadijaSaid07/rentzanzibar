# Deploying RentZanzibar (Neon + Render + Vercel)

This guide explains how to host RentZanzibar online using:
- **Neon** for PostgreSQL database hosting
- **Render** for the Django REST Framework backend (`backend/`)
- **Vercel** for the React + Vite frontend (`frontend/`)

---

## Step 1: Create the PostgreSQL Database on Neon

1. Sign in at https://neon.tech and click **New Project**.
2. Name the project `rentzanzibar` and create the database `rent_db` (or use the default `neondb`).
3. Click **Connect** -> choose **Connection string** (direct or pooled) and copy the full URL:
   `postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require`
4. Keep this URL private - you will paste it into Render as `DATABASE_URL`.

---

## Step 2: Deploy the Django Backend on Render

1. Push your latest code to GitHub (`git push origin main`).
2. Sign in at https://render.com -> click **New +** -> **Web Service**.
3. Connect your GitHub repository `KhadijaSaid07/rentzanzibar`.
4. Configure the service settings:
   - **Name**: `rentzanzibar-api`
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**: `./build.sh`
   - **Start Command**: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`
5. Add these **Environment Variables** in Render:
   - `DJANGO_SECRET_KEY`: generate a long random secret string
   - `DJANGO_DEBUG`: `False`
   - `DATABASE_URL`: paste your Neon PostgreSQL connection string
   - `DJANGO_ALLOWED_HOSTS`: `rentzanzibar-api.onrender.com` (replace with your actual Render hostname)
   - `CORS_ALLOWED_ORIGINS`: `https://your-vercel-app.vercel.app` (update after Step 3)
   - `CSRF_TRUSTED_ORIGINS`: `https://your-vercel-app.vercel.app,https://rentzanzibar-api.onrender.com`
6. Click **Create Web Service**.
   - Render runs `build.sh`, which installs dependencies, collects static files, runs `manage.py migrate`, and seeds Zanzibar locations + categories automatically.
7. Test your live API:
   - Open `https://your-render-service.onrender.com/api/v1/health/` -> should return `{"status": "ok", "database": "connected"}`.
8. Create your production Super Admin:
   - In Render, open the **Shell** tab (or run locally once with `DATABASE_URL` set) and run:
     ```bash
     python manage.py createsuperuser
     ```

---

## Step 3: Deploy the React Frontend on Vercel

1. Sign in at https://vercel.com -> click **Add New...** -> **Project**.
2. Import your GitHub repository `KhadijaSaid07/rentzanzibar`.
3. Configure the project settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add this **Environment Variable** in Vercel:
   - `VITE_API_BASE_URL`: `https://your-render-service.onrender.com/api/v1`
5. Click **Deploy**.
   - `frontend/vercel.json` is already configured with SPA rewrites so page refreshes on `/explore`, `/admin-dashboard`, and `/provider-dashboard` work without 404 errors.

---

## Step 4: Connect Vercel URL Back to Render CORS

1. Copy your live Vercel URL (for example `https://rentzanzibar.vercel.app`).
2. Go back to **Render -> Environment Variables** and update:
   - `CORS_ALLOWED_ORIGINS`: `https://rentzanzibar.vercel.app`
   - `CSRF_TRUSTED_ORIGINS`: `https://rentzanzibar.vercel.app,https://your-render-service.onrender.com`
3. Save changes so Render restarts with the updated CORS settings.

---

## Verification Checklist

- Visit `https://your-render-service.onrender.com/api/v1/health/` -> returns `ok` and `connected`.
- Visit `https://your-vercel-app.vercel.app` -> homepage loads all 6 Zanzibar categories and live listings.
- Log in to `/admin-dashboard` with your Super Admin account -> all stats, activity logs, notifications, and PDF result reports work cleanly.
