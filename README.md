Lab Test Reports Management System (LG5 — BDF)
1. Project Title
Lab Test Reports Management System — Group LG5 (Backend Development Fundamentals)

2. Project Description
The Lab Test Reports Management System is a modular RESTful backend application built with Node.js, Express.js, and MongoDB Atlas (Mongoose). It manages patients, laboratory test results, report publication workflows, user authentication with JWT, and role-based access control (RBAC), while strictly enforcing academic business rules for access, numeric data range validation, and report immutability after publication.

Academic Note: All reference ranges (minimumRange, maximumRange) and sample test values are demonstration data for an academic Backend Development Fundamentals project and are not medical diagnostic recommendations.

3. Problem Statement
Manual or loosely controlled laboratory report workflows suffer from unauthorized result uploads, out-of-range data entry errors, accidental modification of finalized reports, and poor patient data isolation. A structured backend API is needed to enforce authentication, role-based authorization, accepted numeric range validation, and permanent locking of published reports.

4. Project Objectives
Provide secure user registration and login using bcryptjs password hashing and JWT authentication.
Enforce Role-Based Access Control (RBAC) across patient, lab_staff, and admin roles.
Implement full CRUD APIs with filtering, searching, sorting, and pagination for Patients and Lab Test Reports.
Enforce the three mandatory business rules:
Rule 1 (Access Rule): Only authenticated lab_staff users can upload test results.
Rule 2 (Data Rule): Test results must lie within [minimumRange, maximumRange].
Rule 3 (Limit Rule): Published reports are permanently locked against editing and deletion.
Provide centralized validation, consistent error handling, file-based error logging (fs), automated tests, and a complete Postman collection.
5. Technologies Used (BDF Syllabus Only)
JavaScript (Node.js)
Express.js (RESTful routing, JSON middleware, custom & centralized error middleware)
NPM (dependency management)
MongoDB Atlas & Mongoose (schemas, models, ObjectId references, validation, queries)
bcryptjs (password hashing and verification)
jsonwebtoken (JWT generation and verification)
dotenv (environment variable configuration)
Node.js fs / fs/promises & Streams (asynchronous error logging and stream piping)
Node.js built-in node:test (automated unit & integration testing)
Postman (API testing collection)
6. Project Folder Structure
backend/
├── config/
│   └── db.js
├── controllers/
│   ├── authController.js
│   ├── patientController.js
│   └── testController.js
├── middleware/
│   ├── authMiddleware.js
│   ├── errorMiddleware.js
│   ├── roleMiddleware.js
│   └── validationMiddleware.js
├── models/
│   ├── Patient.js
│   ├── Test.js
│   └── User.js
├── routes/
│   ├── authRoutes.js
│   ├── patientRoutes.js
│   └── testRoutes.js
├── validators/
│   ├── authValidator.js
│   ├── patientValidator.js
│   └── testValidator.js
├── utils/
│   ├── generateToken.js
│   ├── logger.js
│   └── seedDemoUsers.js
├── logs/
│   └── .gitkeep
├── tests/
│   └── integration.test.js
├── postman/
│   └── LG5_Lab_Test_Reports.postman_collection.json
├── .env.example
├── .gitignore
├── package.json
├── server.js
└── README.md
7. Database Design
A. User Collection (models/User.js)
Field	Type	Constraints / Notes
name	String	Required, trimmed, 2–100 chars
email	String	Required, unique, lowercase, valid email
password	String	Required, min 6 chars, select: false, hashed via bcryptjs pre-save hook
role	String	Enum: patient, lab_staff, admin (default: patient)
createdAt, updatedAt	Date	Managed by Mongoose timestamps: true
B. Patient Collection (models/Patient.js)
Field	Type	Constraints / Notes
patientId	String	Required, unique, uppercase (e.g., PAT-101)
userId	ObjectId (User)	Optional reference linking a patient record to a patient user account
name	String	Required, 2–100 chars
age	Number	Required, 0 <= age <= 150
gender	String	Required, enum: Male, Female, Other
phone	String	Required, 7–20 phone characters
email	String	Required, unique, lowercase
address	String	Required, 3–300 chars
createdAt, updatedAt	Date	Managed by Mongoose timestamps: true
C. Test Collection (models/Test.js)
Field	Type	Constraints / Notes
patientId	ObjectId (Patient)	Required reference to Patient
testName	String	Required, 2–120 chars
description	String	Optional, max 500 chars
result	Number	Required, must satisfy minimumRange <= result <= maximumRange
minimumRange	Number	Required, minimumRange <= maximumRange
maximumRange	Number	Required
unit	String	Required, 1–30 chars
status	String	Enum: draft, published (default: draft)
uploadedBy	ObjectId (User)	Required reference to uploading lab_staff user
publishedAt	Date	Set automatically when published (null while draft)
createdAt, updatedAt	Date	Managed by Mongoose timestamps: true
8. API Endpoint Documentation
Health Endpoint
Method	Endpoint	Access	Description
GET	/api/health	Public	Verify Express server status
Authentication Endpoints (/api/auth)
Method	Endpoint	Access	Description
POST	/api/auth/register	Public (patient only)	Register a new patient account
POST	/api/auth/login	Public	Authenticate user and receive JWT
GET	/api/auth/me	Authenticated	Get logged-in user's profile
Patient Endpoints (/api/patients)
Method	Endpoint	Access	Description
POST	/api/patients	lab_staff, admin	Create a new patient record
GET	/api/patients	lab_staff, admin, patient (own)	List/filter/search/sort patients
GET	/api/patients/:id	lab_staff, admin, patient (own)	Get a single patient record
PUT	/api/patients/:id	lab_staff, admin	Update patient record
DELETE	/api/patients/:id	admin	Delete patient record
GET	/api/patients/:patientId/tests	lab_staff, admin, patient (own published)	Get test reports for a patient
Patient Query Parameters: search, gender, age, minAge, maxAge, patientId, sortBy (name, age, patientId, createdAt, updatedAt), order (asc/desc), sort, page, limit.

Lab Test Report Endpoints (/api/tests)
Method	Endpoint	Access	Description
POST	/api/tests	lab_staff only	Upload new test report (starts as draft)
GET	/api/tests	lab_staff, admin, patient (own published)	List/filter/search/sort test reports
GET	/api/tests/:id	lab_staff, admin, patient (own published)	Get single test report
PUT	/api/tests/:id	lab_staff only	Update a draft test report
DELETE	/api/tests/:id	lab_staff only	Delete a draft test report
PATCH	/api/tests/:id/publish	lab_staff only	Publish & permanently lock a draft report
Test Query Parameters: patientId, testName, status (draft/published), search, sortBy (testName, result, status, publishedAt, createdAt, updatedAt), order (asc/desc), sort, page, limit.

9. Authentication Workflow
Registration (POST /api/auth/register): Validates name, email, password, and blocks self-registration as lab_staff or admin (403). Checks duplicate emails (409), hashes password with bcryptjs (saltRounds = 10), auto-links any matching unlinked Patient record by email, and returns a signed JWT.
Login (POST /api/auth/login): Validates email/password, compares plaintext password against stored bcrypt hash, and returns a signed JWT (JWT_EXPIRES_IN).
Token Verification (protect middleware): Reads Authorization: Bearer <token>, verifies signature and expiry via jsonwebtoken, fetches the user without password, and attaches req.user. Missing or invalid tokens return 401.
Provisioning Staff/Admin Accounts: Run npm run seed (utils/seedDemoUsers.js) to create controlled demonstration lab_staff and admin accounts in MongoDB Atlas.
10. Authorization Workflow
authorizeRoles(...allowedRoles) checks req.user.role after protect.
Requests from authenticated users lacking the required role receive HTTP 403 Forbidden.
Patient-level isolation:
Patients can only view their own linked Patient profile (GET /api/patients/:id or GET /api/patients).
Patients can only view their own published test reports; draft reports and other patients' reports return HTTP 403 Forbidden or are excluded from patient queries.
11. Explanation of the Three Mandatory Business Rules
Rule 1 — Access Rule: Only authenticated users with the lab_staff role can upload (POST /api/tests), edit drafts (PUT /api/tests/:id), delete drafts (DELETE /api/tests/:id), or publish reports (PATCH /api/tests/:id/publish). Unauthenticated calls receive 401; non-staff roles (patient, admin) receive 403.
Rule 2 — Data Rule: Every test requires testName, minimumRange, maximumRange, unit, and result. Both request validators (validators/testValidator.js) and Mongoose schema validation (models/Test.js) enforce minimumRange <= result <= maximumRange (and minimumRange <= maximumRange). Out-of-range values are rejected with HTTP 400.
Rule 3 — Limit Rule: Reports start in draft status and may be updated or deleted by lab_staff. Once published via PATCH /api/tests/:id/publish, status becomes published with publishedAt recorded, and the report is permanently locked. Both controller checks and Mongoose pre('save') hooks reject any edit or delete attempt on a published report with HTTP 409 Conflict.
12. Installation Instructions
cd backend
npm install
13. Environment Configuration
Copy .env.example to .env inside backend/:

PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_jwt_secret
JWT_EXPIRES_IN=1d
Generate a secret locally with Node.js, then copy its output into JWT_SECRET in .env:

node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
Keep .env private and do not paste the secret into the Postman collection or commit it. Never commit .env or real credentials to Git.

14. MongoDB Atlas Setup
Sign in to MongoDB Atlas and create a free M0 cluster.
Under Database Access, create a database user with read/write permissions.
Under Network Access, allow your IP address (or 0.0.0.0/0 for academic lab testing).
Click Connect -> Drivers, copy the connection string: mongodb+srv://<username>:<password>@<cluster-url>/lg5_lab_reports?retryWrites=true&w=majority
Paste the connection string into MONGODB_URI in backend/.env.
15. How to Start the Server
Seed demonstration lab_staff and admin accounts:
npm run seed
Start the server:
npm start
Or in watch mode during development:
npm run dev
Run automated verification tests:
npm test
16. How to Test Using Postman
Open Postman and import backend/postman/LG5_Lab_Test_Reports.postman_collection.json.
Ensure baseUrl collection variable is http://localhost:5000.
Ensure npm run seed has been executed so labstaff@lg5lab.local and admin@lg5lab.local exist.
To run the expired-token case, add jwtSecret to a local Postman environment as a sensitive value using the same value as JWT_SECRET in .env.
Run the collection folders sequentially (0. Health Check -> A. Registration and Login -> B. Patient Management -> C. Lab Test Management & Business Rules). Test scripts automatically populate patientToken, labStaffToken, adminToken, patientId, and testId and assert HTTP status codes and response payloads.
17. Sample Request & Response JSON
Register (POST /api/auth/register)
Request:

{
  "name": "Aarav Sharma",
  "email": "aarav.patient@example.com",
  "password": "Patient@123"
}
Response (201 Created):

{
  "success": true,
  "message": "User registered successfully",
  "token": "<jwt-token>",
  "user": {
    "id": "6760a1b2c3d4e5f607080901",
    "name": "Aarav Sharma",
    "email": "aarav.patient@example.com",
    "role": "patient"
  }
}
Upload Test Result (POST /api/tests)
Request:

{
  "patientId": "6760a1b2c3d4e5f607080902",
  "testName": "Hemoglobin",
  "description": "Academic demo range hemoglobin test",
  "result": 14.5,
  "minimumRange": 12,
  "maximumRange": 17.5,
  "unit": "g/dL"
}
Response (201 Created):

{
  "success": true,
  "message": "Lab test report created in draft status",
  "data": {
    "_id": "6760a1b2c3d4e5f607080903",
    "testName": "Hemoglobin",
    "result": 14.5,
    "minimumRange": 12,
    "maximumRange": 17.5,
    "unit": "g/dL",
    "status": "draft",
    "publishedAt": null
  }
}
Out-of-Range Result Rejected (POST /api/tests — Rule 2)
Response (400 Bad Request):

{
  "success": false,
  "message": "Test result (25) is outside the accepted range [12, 17.5]",
  "errors": [
    {
      "field": "result",
      "message": "Test result (25) is outside the accepted range [12, 17.5]"
    }
  ]
}
18. Expected HTTP Status Codes
Status Code	Meaning
200 OK	Request succeeded (login, retrieval, update, publish, delete)
201 Created	New user, patient, or draft test report created
400 Bad Request	Validation error, malformed JSON, invalid ObjectId, or out-of-range test result (Rule 2)
401 Unauthorized	Missing, expired, or invalid JWT token, or invalid login credentials
403 Forbidden	Authenticated user lacks required role (Rule 1), self-registration as staff/admin, or patient accessing another patient's/draft data
404 Not Found	Unknown route or non-existent user/patient/test record
409 Conflict	Duplicate email/patientId, or attempt to edit/delete/re-publish a published report (Rule 3)
500 Internal Server Error	Unexpected server failure (logged to logs/error.log)
19. Team Member Responsibilities
Role	Member	ID	Owned Modules
Role 1	Nivas	252U1R7089	server.js, config/db.js, .env.example, Express.js setup & MongoDB Atlas connection
Role 2	Bhargav	252U1R7087	models/User.js, controllers/authController.js (register), utils/seedDemoUsers.js, password hashing
Role 3	Ashwanth	252U1R7072	controllers/authController.js (login, getMe), utils/generateToken.js, routes/authRoutes.js, middleware/authMiddleware.js, middleware/roleMiddleware.js, RBAC & Rule 1 (Access Rule)
Role 4	Sandeep Samuel	252U1R7076	models/Patient.js, models/Test.js, controllers/patientController.js, controllers/testController.js, routes/patientRoutes.js, routes/testRoutes.js, search/filter/sort & Rule 3 (Limit Rule)
Role 5	Pradeep	252U1R7083	validators/*.js, middleware/validationMiddleware.js, middleware/errorMiddleware.js, utils/logger.js, Rule 2 (Data Rule), Postman collection, README, integration tests
20. Conclusion
The LG5 Lab Test Reports Management System delivers a clean, syllabus-compliant Node.js + Express.js + MongoDB Atlas backend with clear module ownership for every team member, strict enforcement of Access, Data, and Limit business rules, and full test/Postman coverage.
Frontend
A complete, responsive React frontend for the LG5 Lab Test Reports Management System — a Backend Development Fundamentals (BDF) academic project.

This frontend connects to and demonstrates the functionality of the existing Node.js, Express.js, and MongoDB Atlas backend. The backend is read-only and was not modified.

⚠️ Backend protection
All backend files remain untouched. A protection report is maintained at the repository root:

BACKEND_PROTECTION_REPORT.md
No backend files were created, modified, or deleted. No new backend routes, dependencies, or schemas were introduced.

Technology stack (frontend only)
Technology	Purpose
React 18	UI library
Vite	Build tool & dev server
React Router DOM	Client-side routing
Axios	HTTP client to the backend
Tailwind CSS	Styling / design system
Lucide React	Icons
Recharts	Charts (status breakdown)
JavaScript (JSX)	Implementation language
No TypeScript, Next.js, Prisma, Firebase, Supabase, or additional server frameworks are used.

Visual identity
Background: Warm light grey #EAEAE6
Surface / sidebar: Jet black #171717
Accent: Electric pixel lime #D9FF36
Text: Pure white #FFFFFF, muted grey #777770
Borders: #D8D8D1
Typography: Headings = Space Grotesk; Body = Inter; Numeric = Space Mono
Project structure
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
Setup
Prerequisites
Node.js (v18+ recommended)
The backend must be running on http://localhost:5000 (see backend README). Seed demo accounts with npm run seed in the backend/ directory.
Install dependencies
cd frontend
npm install
Configure environment
Copy the example environment file:

cp .env.example .env
.env.example contains:

VITE_API_BASE_URL=http://localhost:5000
CORS note: The backend does not configure CORS headers. During development, the Vite dev server (vite.config.js) proxies /api requests to http://localhost:5000 server-to-server, so the browser never makes a direct cross-origin request to the backend. This works without modifying the backend.

If you deploy the frontend separately and point VITE_API_BASE_URL at the backend, direct browser-to-backend requests may be blocked by CORS unless the backend is configured to allow them (backend changes are out of scope for this frontend task).

Run the development server
npm run dev
Open http://localhost:5173

Build for production
npm run build
Preview the production build
npm run preview
Demo accounts
Seeded via npm run seed in the backend:

Email	Password	Role
labstaff@lg5lab.local	LabStaff@123	Lab staff
admin@lg5lab.local	Admin@123	Administrator
Public registration (/register) creates a patient account only. Lab staff and administrator accounts cannot be self-registered (backend restriction).

Features by module
Authentication
Login (POST /api/auth/login)
Registration as patient (POST /api/auth/register)
Session restoration & validation via GET /api/auth/me
JWT sent as Authorization: Bearer <token>
Auto-logout on 401 (expired/invalid token)
Protected frontend routes with role-based access
Dashboard
Statistics derived from live backend data (total patients, total tests, pending/published reports)
Test reports by status chart
Recent test reports
Quick actions
Patients (CRUD)
List with search, gender/age filtering, pagination
View patient details + their test reports
Add / edit patient (lab_staff, admin)
Delete patient (admin only)
Confirmation before deletion
Test reports
List with search, status filter, patient filter, pagination
Create draft report (lab_staff only)
Edit / delete draft report (lab_staff only)
Publish report → permanently locked (lab_staff only)
View report details (read-only when published)
Reports
Report list (tests), filter by published/draft
Print-friendly report details view
Published reports are read-only
Profile & settings
Staff profile from GET /api/auth/me
Session & security information
Role-based capabilities
Logout
Application information (read-only; no profile-update endpoint exists in the backend)
Business rules respected (enforced by backend)
Access Rule: Only lab_staff can create, update, delete, or publish test reports.
Data Rule: Test result must fall within [minimumRange, maximumRange]. Out-of-range values are rejected.
Limit Rule: Published reports cannot be edited or deleted.
The frontend disables or hides restricted actions based on the user's role, but the backend remains the actual security authority. All validation errors returned by the backend are displayed.

Known limitations
No statistics endpoint exists in the backend; dashboard statistics are derived from the patients and tests list endpoints.
No profile-update endpoint exists; the profile page is read-only.
No PDF generation endpoint exists; reports are printable via the browser's print function.
The backend does not configure CORS; the Vite dev proxy avoids cross-origin issues during local development.
License
ISC — see backend LICENSE conventions. Academic project (BDF).
