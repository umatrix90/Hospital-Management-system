# Aiven PostgreSQL setup

1. Install dependencies with `npm install` in `Backend`.
2. In `Backend/.env`, set `HMS_DATABASE=postgres`, `DATABASE_URL` to the Aiven service URI, and `PGSSL_CA_PATH=ca.pem`.
3. Download the project's CA certificate from Aiven and save it as `Backend/ca.pem`. Alternatively set `PGSSL_CA` to the certificate text with newline escapes; use only one CA setting.
4. Run `npm run db:migrate` in `Backend`, then run `npm start` from the project root and open `http://localhost:5000`.

Local configuration is stored in the single `Backend/.env` file. For a new checkout, create it with these placeholders and fill in your own values:

```env
NODE_ENV=development
PORT=5000
HMS_DATABASE=postgres
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE
PGSSL_CA_PATH=ca.pem
PG_POOL_MAX=5
TRUST_PROXY_HOPS=0
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
CORS_ORIGIN=http://localhost:5000,http://127.0.0.1:5000,http://localhost:5500
GEMINI_API_KEY=
```

The application verifies the Aiven server certificate and hostname. Do not commit `.env` or the CA file. Local MySQL data is a separate database and is not automatically copied to Aiven. The backup/import scripts can be used for a reviewed migration; importing is refused if the destination contains records.

For deployment, set `DATABASE_URL`, `PGSSL_CA` (certificate PEM), a unique `JWT_SECRET` of at least 32 characters, `NODE_ENV=production`, and the frontend origin in `CORS_ORIGIN` as environment variables on the backend host. Set `PG_POOL_MAX` to fit the Aiven connection limit across all running instances. Never put credentials in frontend code.

## Render backend and Netlify frontend

Create the first admin from `http://localhost:5000` before deployment. Production startup refuses to run without an admin, and first-time setup is disabled in production. Rotate any exposed Aiven password and use the new service URI below.

For Render, select the repository with root directory `Backend`, build command `npm ci`, start command `npm start`, and health check path `/api/health`. Configure these environment variables in Render:

- `NODE_ENV=production`
- `DATABASE_URL`: the new Aiven service URI.
- `PGSSL_CA`: the complete Aiven CA certificate PEM (or use a securely provisioned `PGSSL_CA_PATH`, not both).
- `JWT_SECRET`: a unique random secret of at least 32 characters.
- `CORS_ORIGIN`: the exact HTTPS Netlify origin, without a trailing slash. Separate multiple origins with commas.
- `TRUST_PROXY_HOPS=1` when Render is the single trusted reverse proxy; use `0` for a direct connection.
- `PG_POOL_MAX=5` or less as needed for Aiven's connection limit across instances.

Do not set `PORT` on Render; use the platform-provided value. On Netlify, set `HMS_API_BASE` to the Render HTTPS URL ending in `/api`, then deploy the frontend. Verify the health endpoint and login on the deployed site.

Login limiting uses in-memory storage per backend instance; a restart clears the counters. A shared rate-limit store is needed for coordinated limits across multiple instances. Keep database backups and test restore separately before using real records. The browser currently caches hospital data in local storage, so do not use real patient data on shared devices without an appropriate security and privacy review.

## Staff access

An administrator can add doctor and receptionist accounts from Settings → User Management. Both roles can access and modify all hospital workflows, including clinical records and billing. They cannot open system settings, manage users, or access bulk backup, restore, reset, or sync-write endpoints. Staff synchronization includes only their own user profile and basic hospital details. These role permissions are enforced by the backend, and are not limited to hiding menu items. Use separate accounts and passwords for each staff member.
