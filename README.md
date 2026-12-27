# MediCare Hospital Management System

MediCare is a full-stack hospital management system for managing clinical and administrative workflows. It combines a browser-based frontend with a Node.js and Express REST API.

**Live Demo:** [https://hms-ptc.vercel.app/](https://hms-ptc.vercel.app/)

## Features

- Patient and doctor records, appointments, and prescriptions
- Lab tests, ward and bed management, billing, and reports
- Dashboard, hospital settings, activity logs, and user management
- AI-assisted medical report analysis and chat, with optional Gemini integration
- Backup and restore, with role-based access for administrators and staff

AI-generated information requires review by a qualified clinician before use in patient care.

## Technology stack

- **Frontend:** HTML, CSS, JavaScript, Chart.js
- **Backend:** Node.js, Express
- **Database:** PostgreSQL by default; MySQL is available for local use

## Getting started

### Prerequisites

- Node.js 18 or newer and npm
- A running PostgreSQL database (or a local MySQL database)

### Installation

1. Install backend dependencies from the project root:

   ```bash
   cd Backend
   npm install
   ```

2. Create `Backend/.env` and configure your PostgreSQL connection:

   ```env
   NODE_ENV=development
   PORT=5000
   HMS_DATABASE=postgres
   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/hms_db
   JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
   CORS_ORIGIN=http://localhost:5000,http://127.0.0.1:5000,http://localhost:5500
   GEMINI_API_KEY=
   ```

   Replace the database credentials with your own. `GEMINI_API_KEY` is optional. For Aiven PostgreSQL and certificate configuration, see [Aiven setup](Backend/AIVEN_SETUP.md). Keep credentials and certificates out of version control.

3. Start the application from the project root:

   ```bash
   npm start
   ```

4. Open [http://localhost:5000](http://localhost:5000). On an empty database, create the first administrator account from the login page. The server initializes the database schema at startup.

For local MySQL, set `HMS_DATABASE=mysql` and configure `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE` in `Backend/.env`. See [MySQL setup](Backend/MYSQL_SETUP.md) for details and migration instructions.

## Commands

Run these from the project root:

| Command | Description |
| --- | --- |
| `npm start` | Start the backend and serve the frontend |
| `npm run dev` | Start the backend with Node's watch mode |
| `npm test` | Run the backend test suite |
| `npm run build` | Configure the frontend API URL for a separate deployment; requires `HMS_API_BASE` |

PostgreSQL migration and database import commands are available in [Backend/package.json](Backend/package.json). Check the database setup guides before running migration or import commands.

## Project structure

```text
Frontend/              HTML pages, styles, and browser JavaScript
Backend/
  config/              Application configuration
  controllers/         API request handlers
  database/            Database access, migrations, and setup scripts
  middleware/          Authentication, logging, and error handling
  routes/              REST API routes
  test/                Backend tests
  server.js            Express entry point
scripts/               Frontend deployment configuration
```

## API

The API is served under `/api`. Use `GET /api/health` to check server and database connectivity. The main modules are `/auth`, `/patients`, `/doctors`, `/appointments`, `/prescriptions`, `/labs`, `/wards`, `/billing`, `/reports`, `/settings`, `/activity`, `/ai`, and `/sync`. Most routes require authentication; some require administrator access. See the [backend README](Backend/README.md) for a more detailed endpoint reference.

## Deployment

Production requires PostgreSQL, a `DATABASE_URL`, a random `JWT_SECRET` of at least 32 characters, and HTTPS origins in `CORS_ORIGIN`. Create the first administrator locally against the target database before production startup. For a separate frontend deployment, set `HMS_API_BASE` to the HTTPS backend URL ending in `/api` during the build. The [Aiven deployment guide](Backend/AIVEN_SETUP.md) includes Render and Netlify configuration.

The browser caches hospital data locally. Review privacy and security requirements before using real patient information, especially on shared devices. Keep backups and test restoration separately.

## License

ISC, as specified in [package.json](package.json).
