# AI-Powered SaaS Platform

Full-stack starter for an AI SaaS product with FastAPI, Next.js, PostgreSQL, JWT/OAuth2-ready auth, Stripe subscriptions, file uploads, dashboard analytics, and an admin panel.

## Quick Start Without Docker

Use this path if you do not have Docker Desktop installed.

From the project root:

```powershell
.\start-local.ps1
```

Then open:

- Frontend: http://127.0.0.1:3000
- Backend API: http://127.0.0.1:8000/docs

If you prefer to run each server manually:

```powershell
cd backend
copy .env.example .env
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

In a second terminal:

```powershell
cd frontend
copy .env.local.example .env.local
npm install
npm run dev -- -H 127.0.0.1 -p 3000
```

## Quick Start With Docker

Use this path if Docker Desktop is installed and running.

1. Copy `.env.example` to `.env` and fill provider keys when needed.
2. Run the stack from the project root:

```bash
docker compose up --build
```

3. Open:

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000/docs

Docker uses PostgreSQL. The non-Docker local setup uses SQLite so you can run the demo without installing a database.

## Default Flow

- Register a user from the app.
- Log in to receive a JWT.
- Generate AI text from the dashboard.
- Upload files through the dashboard.
- Create Stripe checkout sessions from Pricing.
- View admin data with an admin user.

The first registered user is automatically assigned the `admin` role.

## Provider Setup

- OpenAI: set `OPENAI_API_KEY` and optionally `OPENAI_MODEL`.
- Stripe: set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and price IDs for `STRIPE_PRICE_STARTER` and `STRIPE_PRICE_PRO`.
- Google OAuth2: set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`. The callback route is scaffolded and ready for code exchange/session creation.

## Project Layout

```text
backend/   FastAPI app, SQLAlchemy models, auth, billing, AI, uploads
frontend/  Next.js app router UI, API client, auth state, dashboard
```

## AWS Deployment Notes

- Build and push both images to Amazon ECR.
- Run PostgreSQL on Amazon RDS.
- Run backend and frontend on ECS Fargate or Elastic Beanstalk.
- Store secrets in AWS Secrets Manager or SSM Parameter Store.
- Put CloudFront and an ALB in front of the services.
