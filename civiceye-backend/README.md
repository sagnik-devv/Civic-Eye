# CivicEye Punjab — Production Flask Backend

Production REST API for **CivicEye**, an AI-powered civic issue reporting and municipal intelligence platform operating exclusively in **Punjab, India**.

## Architecture
- **Framework**: Python Flask + Gunicorn
- **Database**: PostgreSQL + SQLAlchemy + Flask-Migrate (Alembic)
- **Auth**: JWT (`Flask-JWT-Extended`) + bcrypt password hashing + rotating refresh tokens
- **AI**: Google Gemini API (`google-genai` SDK) with strict Pydantic structured JSON output (English, Punjabi Gurmukhi, Hindi Devanagari)
- **Storage**: Private AWS S3 bucket with Pillow image validation and presigned URLs
- **Policy**: Zero mock data. Unconfigured external services fail safely with `503`.

## Setup

### 1. Python Environment
```bash
cd civiceye-backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Environment Variables
Copy `.env.example` to `.env` and fill in real values:
- `SECRET_KEY`, `JWT_SECRET_KEY`
- `DATABASE_URL` (PostgreSQL connection string)
- `GEMINI_API_KEY` (Google AI Studio / Vertex Gemini API key)
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET`
- `FRONTEND_ORIGIN=http://localhost:3000`

### 3. Database Migrations & Official Punjab Districts
```bash
flask --app run.py db init   # only if migrations/ does not exist
flask --app run.py db migrate -m "initial schema"
flask --app run.py db upgrade
flask --app run.py import-punjab-districts
```

### 4. First Super-Admin Provisioning
```bash
export SUPER_ADMIN_EMAIL="admin@yourdomain.gov.in"
export SUPER_ADMIN_NAME="Punjab Operations Lead"
export SUPER_ADMIN_PASSWORD="use-a-strong-12+-char-password"
flask --app run.py create-super-admin
```

### 5. Run Backend Server
Development:
```bash
flask --app run.py run --host=0.0.0.0 --port=5000
```
Production:
```bash
gunicorn -w 4 -b 0.0.0.0:5000 run:app
```

### 6. OpenAPI / Swagger Docs
- OpenAPI JSON: `http://localhost:5000/api/v1/openapi.json`
- Swagger UI: `http://localhost:5000/api/v1/docs`

### 7. Automated Tests
```bash
pytest -v
```
