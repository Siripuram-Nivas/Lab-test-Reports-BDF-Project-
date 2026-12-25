# LG5 Lab Test Reports Management System — Frontend

A complete, responsive React frontend for the **LG5 Lab Test Reports Management System** — a Backend Development Fundamentals (BDF) academic project.

This frontend connects to and demonstrates the functionality of the existing **Node.js, Express.js, and MongoDB Atlas** backend. The backend is **read-only** and was not modified.

## ⚠️ Backend protection

All backend files remain untouched. A protection report is maintained at the repository root:

- `BACKEND_PROTECTION_REPORT.md`

No backend files were created, modified, or deleted. No new backend routes, dependencies, or schemas were introduced.

## Technology stack (frontend only)

| Technology | Purpose |
|------------|---------|
| React 18 | UI library |
| Vite | Build tool & dev server |
| React Router DOM | Client-side routing |
| Axios | HTTP client to the backend |
| Tailwind CSS | Styling / design system |
| Lucide React | Icons |
| Recharts | Charts (status breakdown) |
| JavaScript (JSX) | Implementation language |

No TypeScript, Next.js, Prisma, Firebase, Supabase, or additional server frameworks are used.

## Visual identity

- **Background:** Warm light grey `#EAEAE6`
- **Surface / sidebar:** Jet black `#171717`
- **Accent:** Electric pixel lime `#D9FF36`
- **Text:** Pure white `#FFFFFF`, muted grey `#777770`
- **Borders:** `#D8D8D1`
- **Typography:** Headings = Space Grotesk; Body = Inter; Numeric = Space Mono

## Project structure

```
frontend/
├── public/
├── src/
│   ├── assets/            # LG5 logo
│   ├── components/        # Sidebar, Topbar, StatCard, DataTable, badges, dialogs, etc.
│   ├── context/           # AuthContext (JWT session)
│   ├── hooks/             # useAuth
│   ├── layouts/           # DashboardLayout
│   ├── pages/             # Login, Register, Dashboard, Patients, Tests, Reports, Profile, Settings, NotFound
│   ├── services/          # api.js (central Axios instance)
│   ├── utils/             # formatters.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── .env.example
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

## Setup

### Prerequisites

- Node.js (v18+ recommended)
- The backend must be running on `http://localhost:5000` (see backend README). Seed demo accounts with `npm run seed` in the `backend/` directory.

### Install dependencies

```bash
cd frontend
npm install
```

### Configure environment

Copy the example environment file:

```bash
cp .env.example .env
```

`.env.example` contains:

```
VITE_API_BASE_URL=http://localhost:5000
```

**CORS note:** The backend does not configure CORS headers. During development, the Vite dev server (`vite.config.js`) proxies `/api` requests to `http://localhost:5000` server-to-server, so the browser never makes a direct cross-origin request to the backend. This works without modifying the backend.

If you deploy the frontend separately and point `VITE_API_BASE_URL` at the backend, direct browser-to-backend requests may be blocked by CORS unless the backend is configured to allow them (backend changes are out of scope for this frontend task).

### Run the development server

```bash
npm run dev
```

Open http://localhost:5173

### Build for production

```bash
npm run build
```

### Preview the production build

```bash
npm run preview
```

## Demo accounts

Seeded via `npm run seed` in the backend:

| Email | Password | Role |
|-------|----------|------|
| labstaff@lg5lab.local | LabStaff@123 | Lab staff |
| admin@lg5lab.local | Admin@123 | Administrator |

Public registration (`/register`) creates a **patient** account only. Lab staff and administrator accounts cannot be self-registered (backend restriction).

## Features by module

### Authentication
- Login (`POST /api/auth/login`)
- Registration as patient (`POST /api/auth/register`)
- Session restoration & validation via `GET /api/auth/me`
- JWT sent as `Authorization: Bearer <token>`
- Auto-logout on 401 (expired/invalid token)
- Protected frontend routes with role-based access

### Dashboard
- Statistics derived from live backend data (total patients, total tests, pending/published reports)
- Test reports by status chart
- Recent test reports
- Quick actions

### Patients (CRUD)
- List with search, gender/age filtering, pagination
- View patient details + their test reports
- Add / edit patient (lab_staff, admin)
- Delete patient (admin only)
- Confirmation before deletion

### Test reports
- List with search, status filter, patient filter, pagination
- Create draft report (lab_staff only)
- Edit / delete draft report (lab_staff only)
- Publish report → permanently locked (lab_staff only)
- View report details (read-only when published)

### Reports
- Report list (tests), filter by published/draft
- Print-friendly report details view
- Published reports are read-only

### Profile & settings
- Staff profile from `GET /api/auth/me`
- Session & security information
- Role-based capabilities
- Logout
- Application information (read-only; no profile-update endpoint exists in the backend)

## Business rules respected (enforced by backend)

1. **Access Rule:** Only `lab_staff` can create, update, delete, or publish test reports.
2. **Data Rule:** Test result must fall within `[minimumRange, maximumRange]`. Out-of-range values are rejected.
3. **Limit Rule:** Published reports cannot be edited or deleted.

The frontend disables or hides restricted actions based on the user's role, but the backend remains the actual security authority. All validation errors returned by the backend are displayed.

## Known limitations

- No statistics endpoint exists in the backend; dashboard statistics are derived from the patients and tests list endpoints.
- No profile-update endpoint exists; the profile page is read-only.
- No PDF generation endpoint exists; reports are printable via the browser's print function.
- The backend does not configure CORS; the Vite dev proxy avoids cross-origin issues during local development.

## License

ISC — see backend LICENSE conventions. Academic project (BDF).
