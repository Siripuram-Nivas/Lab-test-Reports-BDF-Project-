
# LG5 Lab Test Reports Management System

Full-stack laboratory test reports and patient diagnostics management system built for the **Backend Development Fundamentals (BDF)** project (`Lab-test-Reports-BDF-Project-`).

## Tech Stack

### Backend
- **Runtime & Framework**: Node.js, Express (`^4.21.2`)
- **Database**: MongoDB Atlas with Mongoose (`^8.9.5`)
- **Authentication & Security**: JWT (`jsonwebtoken`), `bcryptjs`, `dotenv`
- **Testing**: Node.js built-in test runner (`node --test tests/*.test.js`)

### Frontend
- **UI & Routing**: React 18 (`^18.3.1`), React Router (`^6.26.0`)
- **Build & Styling**: Vite (`^5.4.10`), Tailwind CSS (`^3.4.13`)
- **Data & Icons**: Axios (`^1.7.7`), Recharts (`^2.13.0`), Lucide React (`^0.454.0`)

## Project Structure

```text
├── backend/          # Express REST API, Mongoose models, auth & validation
│   ├── config/       # Database connection setup
│   ├── controllers/  # Route handlers
│   ├── middleware/   # Auth & centralized error handling
│   ├── models/       # Mongoose schemas
│   ├── routes/       # API route definitions
│   ├── tests/        # Automated backend tests
│   ├── utils/        # Seed script & helpers
│   ├── validators/   # Request payload validation
│   └── server.js     # Express app & server entrypoint
├── frontend/         # React + Vite + Tailwind CSS client
│   └── src/
│       ├── assets/   # Local SVG & static assets
│       ├── components/
│       ├── context/  # AuthContext session management
│       ├── hooks/
│       ├── layouts/
│       ├── pages/    # Login, Register, Dashboard, Patients, Tests, Reports
│       └── services/ # Axios API client
└── postman/          # API collection files
```

## Getting Started

### Clone the Repository

```bash
git clone https://github.com/Siripuram-Nivas/Lab-test-Reports-BDF-Project-.git
cd Lab-test-Reports-BDF-Project-
```

### 1. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in `backend/` (based on `backend/.env.example`) with your configuration:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=1d
```

Optional: seed demo users (`npm run seed`), then start the backend server:

```bash
npm start
# or for watch mode:
npm run dev
```

The API server runs on `http://localhost:5000` with health check at `GET /api/health`.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

## Available Scripts

| Directory | Command | Description |
| --- | --- | --- |
| `backend/` | `npm start` | Start the Express server |
| `backend/` | `npm run dev` | Start the server with `node --watch` |
| `backend/` | `npm run seed` | Seed demo users (`utils/seedDemoUsers.js`) |
| `backend/` | `npm test` | Run backend tests (`node --test tests/*.test.js`) |
| `frontend/` | `npm run dev` | Start the Vite development server |
| `frontend/` | `npm run build` | Build production assets into `dist/` |
| `frontend/` | `npm run preview` | Preview the production build |

## API Endpoints Overview

- `GET /api/health` — Server health & status check
- `/api/auth` — User registration, login, and session verification
- `/api/patients` — Patient record management
- `/api/tests` — Lab test & report management
