# Backend Protection Report — LG5 Lab Test Reports Management System

## Status
The backend is **READ-ONLY**. No backend files were inspected for modification purposes only; all backend files remain exactly as they existed before frontend development began.

## Backend Files That Must NOT Be Modified

| File | Reason / Role |
|------|---------------|
| `backend/server.js` | Express app entrypoint; route mounting, middleware, server startup |
| `backend/config/db.js` | MongoDB Atlas connection configuration |
| `backend/models/User.js` | User schema (name, email, password, role), bcrypt hashing |
| `backend/models/Patient.js` | Patient schema (patientId, demographics, userId reference) |
| `backend/models/Test.js` | Test schema (patientId, result, ranges, unit, status, upload rules) |
| `backend/routes/authRoutes.js` | Auth route definitions (/register, /login, /me) |
| `backend/routes/patientRoutes.js` | Patient CRUD route definitions |
| `backend/routes/testRoutes.js` | Test report CRUD + publish route definitions |
| `backend/controllers/authController.js` | Register, login, getMe controllers |
| `backend/controllers/patientController.js` | Patient CRUD controllers |
| `backend/controllers/testController.js` | Test CRUD + publish controllers |
| `backend/middleware/authMiddleware.js` | JWT Bearer token protection (`protect`) |
| `backend/middleware/roleMiddleware.js` | Role-based authorization (`authorizeRoles`) |
| `backend/middleware/validationMiddleware.js` | Request validation + ObjectId param middleware |
| `backend/middleware/errorMiddleware.js` | Centralized error handling, AppError, asyncHandler |
| `backend/validators/authValidator.js` | Register/login input validation |
| `backend/validators/patientValidator.js` | Patient create/update validation + ObjectId helper |
| `backend/validators/testValidator.js` | Test input validation + range bounds validation |
| `backend/utils/generateToken.js` | JWT sign/verify utilities |
| `backend/utils/logger.js` | File-based error logging (fs) |
| `backend/utils/seedDemoUsers.js` | Demo lab_staff/admin account provisioning |
| `backend/package.json` | Backend dependencies (express, mongoose, bcryptjs, jsonwebtoken, dotenv) |
| `backend/package-lock.json` | Backend dependency lockfile |
| `backend/.env` | Backend environment (MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, PORT) |
| `backend/.env.example` | Backend environment template |
| `backend/.gitignore` | Backend gitignore |
| `backend/tests/integration.test.js` | Backend automated integration tests |
| `backend/postman/` | Postman collection |
| `backend/logs/` | Error log directory |
| `backend/README.md` | Backend documentation |

## API Contracts Discovered (Frontend Must Consume As-Is)

### Authentication
| Method | Endpoint | Access | Body | Response |
|--------|----------|--------|------|----------|
| POST | `/api/auth/register` | Public (patient only) | `{ name, email, password, role? }` | `201 { success, token, user: {id,name,email,role} }` |
| POST | `/api/auth/login` | Public | `{ email, password }` | `200 { success, token, user }` |
| GET | `/api/auth/me` | Private (Bearer) | — | `200 { success, user }` |

**Auth header format:** `Authorization: Bearer <JWT>` (verified by `authMiddleware.protect`)

### Patients
| Method | Endpoint | Access | Notes |
|--------|----------|--------|-------|
| POST | `/api/patients` | lab_staff, admin | `{ patientId, name, age, gender, phone, email, address, userId? }` |
| GET | `/api/patients` | lab_staff, admin, patient | Query: search, gender, age, minAge, maxAge, patientId, sortBy, order, sort, page, limit |
| GET | `/api/patients/:id` | lab_staff, admin, patient (own) | |
| PUT | `/api/patients/:id` | lab_staff, admin | Partial update allowed |
| DELETE | `/api/patients/:id` | admin only | |
| GET | `/api/patients/:patientId/tests` | lab_staff, admin, patient (own published) | Patient's test reports |

### Lab Test Reports
| Method | Endpoint | Access | Notes |
|--------|----------|--------|-------|
| POST | `/api/tests` | lab_staff only | Creates `draft` report `{ patientId, testName, description?, result, minimumRange, maximumRange, unit }` |
| GET | `/api/tests` | lab_staff, admin, patient | Query: patientId, status, testName, search, sortBy, order, sort, page, limit |
| GET | `/api/tests/:id` | lab_staff, admin, patient (own published) | |
| PUT | `/api/tests/:id` | lab_staff only | Update draft only; published locked (409) |
| DELETE | `/api/tests/:id` | lab_staff only | Delete draft only; published locked (409) |
| PATCH | `/api/tests/:id/publish` | lab_staff only | Publish draft → permanently locked |

## Mandatory Business Rules (Frontend Must Respect)

1. **Access Rule:** Only `lab_staff` can create, update, delete, or publish test reports. `patient` and `admin` receive 403 for test mutations.
2. **Data Rule:** `minimumRange <= result <= maximumRange` (and `minimumRange <= maximumRange`). Out-of-range values rejected with 400.
3. **Limit Rule:** Published reports (`status === 'published'`) cannot be edited or deleted (409 Conflict). Reports start as `draft`.

## Demo Accounts (Seeded via `npm run seed`)
- `labstaff@lg5lab.local` / `LabStaff@123` (role: lab_staff)
- `admin@lg5lab.local` / `Admin@123` (role: admin)
- Public registration (`POST /api/auth/register`) creates `patient` role only.

## CORS Note
The backend does **not** install or configure a CORS middleware (`cors` package is absent from `backend/package.json`, and no CORS headers are set in `backend/server.js`). The frontend runs on the Vite dev server (default port 5173) while the backend runs on port 5000. Direct browser-to-backend requests from a different origin may be blocked by CORS.

**Frontend-only mitigation (no backend change):** The Vite development server proxies `/api` requests to `http://localhost:5000` server-to-server, so the browser never makes a direct cross-origin request to the backend. This is configured in `frontend/vite.config.js`. For production deployment, the frontend must be served from the same origin as the backend or behind a reverse proxy that forwards `/api`.

## Verification Checklist (Post-Implementation)
- [ ] No file inside `backend/` was created, modified, or deleted
- [ ] `backend/package.json` dependencies unchanged
- [ ] No new backend routes, controllers, models, or middleware added
- [ ] No MongoDB schema changes
- [ ] All new code lives inside `frontend/`
- [ ] Frontend `npm run build` succeeds
- [ ] JWT sent as `Authorization: Bearer <token>`; JWT secret never exposed in frontend
