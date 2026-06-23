# GrantTrack

A full-stack grant management application for tracking, managing, and reporting on grants throughout their lifecycle. Built with a FastAPI (Python) backend and a React frontend.

## Project Structure

```
├── backend/          # FastAPI backend (Python)
├── frontend/         # React frontend (Vite + TypeScript)
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- **Docker & Docker Compose** (recommended) — or —
- **Python 3.11+** and **Node.js 18+** for manual setup
- **PostgreSQL 16** (if running without Docker)

### Quick Start with Docker Compose

The fastest way to run the entire stack:

```bash
docker-compose up --build
```

This starts three services:

| Service    | URL                        | Description              |
| ---------- | -------------------------- | ------------------------ |
| Frontend   | http://localhost:3000       | React SPA (served by Nginx) |
| Backend    | http://localhost:8000       | FastAPI REST API         |
| Database   | localhost:5432              | PostgreSQL 16            |

To stop all services:

```bash
docker-compose down
```

To stop and remove persisted data:

```bash
docker-compose down -v
```

### Manual Setup

#### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Copy the environment template and adjust values as needed:

```bash
cp .env.example .env
```

Start the development server:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at http://localhost:8000. Interactive docs are at http://localhost:8000/docs.

#### Frontend

```bash
cd frontend
npm install
```

Copy the environment template and adjust values as needed:

```bash
cp .env.example .env
```

Start the development server:

```bash
npm run dev
```

The frontend will be available at http://localhost:5173 (Vite dev server).

## Environment Variables

Each tier has its own `.env.example` file documenting the required environment variables:

- `backend/.env.example` — Database URL, JWT secret, CORS origins, etc.
- `frontend/.env.example` — API base URL, etc.

Copy each `.env.example` to `.env` and fill in the values before running.

## API

All backend endpoints are prefixed with `/api/v1/`. A health check is available at `GET /api/health`.

## License

This project is **private and proprietary**. All rights reserved. Unauthorized copying, distribution, or modification of this project is strictly prohibited.
