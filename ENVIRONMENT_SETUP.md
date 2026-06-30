# Environment Setup Guide

## Files Created

- `backend/.env.example`
- `frontend/.env.example`

Create real `.env` files from these examples before running the project.

## Backend Variables

### Server

| Variable | Required | Example | Used in |
| --- | --- | --- | --- |
| `PORT` | Optional | `3888` | `backend/index.js:50` |

`PORT` controls the Express server port. If it is missing, the backend defaults to `3888`.

### Database

| Variable | Required | Example | Used in |
| --- | --- | --- | --- |
| `DB_HOST` | Required | `localhost` | `backend/db/db.config.js:4` |
| `DB_PORT` | Required | `3306` | `backend/db/db.config.js:5` |
| `DB_USER` | Required | `root` | `backend/db/db.config.js:6` |
| `DB_PASSWORD` | Required | `your_mysql_password` | `backend/db/db.config.js:7` |
| `DB_DATABASE` | Required | `gpt_clone` | `backend/db/db.config.js:8` |
| `DB_CA_CERT` | Optional/inactive | certificate text | `backend/db/db.config.js:13` commented out |

The backend uses `mysql2/promise` and creates a pool in `backend/db/db.config.js`. The database must contain the `conversations` table from `backend/db/schema.sql`.

### API Keys

| Variable | Required | Example | Used in |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Required | `your_gemini_api_key` | `backend/src/api/chat/service/chat.service.js:6` |
| `GEMINI_MODEL` | Optional | `gemini-2.0-flash-lite` | `backend/src/api/chat/service/chat.service.js:4` |

`GEMINI_API_KEY` is required for the Google Gemini client. `GEMINI_MODEL` is optional because the code defaults to `gemini-2.0-flash-lite`.

## Frontend Variables

### Frontend

| Variable | Required | Example | Used in |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Optional but recommended | `http://localhost:3888/api` | `frontend/src/App.jsx:9` |

The frontend now reads `VITE_API_BASE_URL` through Vite. If it is missing, it falls back to the existing deployed backend URL: `https://gpt-backend-a6b2.onrender.com/api`.

## Setup Before Running

1. Install dependencies:
   - `cd backend && npm install`
   - `cd frontend && npm install`
2. Create backend env file:
   - Copy `backend/.env.example` to `backend/.env`.
   - Fill in your MySQL credentials and Gemini API key.
3. Create the MySQL database:
   - Create a database named `gpt_clone`, or use another name and update `DB_DATABASE`.
   - Run `backend/db/schema.sql` against that database.
4. Create frontend env file:
   - Copy `frontend/.env.example` to `frontend/.env`.
   - For local development, keep `VITE_API_BASE_URL=http://localhost:3888/api`.
5. Start backend from `backend`:
   - The package currently has no `start` or `dev` script, so run `node index.js`.
6. Start frontend from `frontend`:
   - Run `npm run dev`.

## Notes

- The project loads backend env vars with `dotenv/config` in `backend/index.js:1`.
- No authentication, payment provider, email service, or cloud storage env variables are used by the project code.
- The only inferred missing env variable is `VITE_API_BASE_URL`, because `frontend/src/App.jsx` previously hardcoded the deployed backend URL.
