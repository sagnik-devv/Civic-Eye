# Civic-Eye

CivicEye Punjab is an AI-powered civic issue reporting, municipal intelligence, and authority directory platform exclusively for **Punjab, India** (covering all 23 districts).

## Architecture

- **Frontend**: Next.js 16 (App Router, TypeScript, CSS)
  - Citizen Portal (`/`, `/report`, `/my-reports`, `/authorities`, `/districts`, `/help`, `/login`, `/register`)
  - Field Staff Portal (`/staff/login`, `/authority/*`)
  - Administrator Portal (`/admin/login`, `/admin/*`)
  - Floating Multilingual AI Civic Assistant (English, Punjabi, Hindi)
- **Backend**: Flask 3 (`civiceye-backend/`), SQLAlchemy + Alembic migrations, PostgreSQL, Flask-JWT-Extended
- **AI Integration**: Google Gemini API (`google-genai` SDK) for multimodal civic issue analysis, severity/safety triage, AI Civic Assistant, duplicate detection, and administrative operational summaries/reports
- **Storage**: AWS S3 (`boto3`) with Pillow image validation & signed URLs

## Local Setup

1. Configure `civiceye-backend/.env` (from `civiceye-backend/.env.example`) and `.env.local` (from `.env.example`).
2. Run backend migrations & server:
   ```bash
   cd civiceye-backend
   .venv/bin/flask --app run.py db upgrade
   .venv/bin/flask --app run.py run --host=0.0.0.0 --port=5050
   ```
3. Run frontend dev server:
   ```bash
   npm install
   npm run dev
   ```
