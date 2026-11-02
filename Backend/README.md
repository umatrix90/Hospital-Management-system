# 🏥 MediCare General Hospital — HMS Backend API

Enterprise RESTful Backend API for Hospital Management System (HMS), built with **Node.js**, **Express.js**, and an ACID-compliant persistent JSON storage engine.

---

## 🌟 Key Features

- **Full REST API Suite**: 13 comprehensive modules covering all hospital clinical and administrative workflows.
- **Unified Full-Stack Server**: The backend automatically serves the frontend at `http://localhost:5000/` while powering all `/api/*` endpoints.
- **Zero-Setup Database**: Self-contained persistent database storage (`Backend/data/hms_database.json`) with automatic seeding and atomic writes.
- **AI Clinical Engine**: Built-in rule-based biomarker analysis for Dengue, Diabetes, Liver, Kidney, and Thyroid tests, with Hindi and English diagnoses and medication advice, plus optional Google Gemini API support.
- **Hybrid Real-Time Sync**: Synchronizes client requests instantly while preserving offline resilience.
- **Data Portability**: Full backup export (`GET /api/sync/backup`), restore (`POST /api/sync/restore`), and reset capabilities.

---

## 🚀 Quick Start (कैसे चलाएं)

### 1. Requirements
- Node.js (v18 or higher recommended)
- npm

### 2. Start the Server
```bash
cd Backend
npm start
```
*(Development mode with auto-reload: `npm run dev`)*

### 3. Open in Browser
Visit: **[http://localhost:5000](http://localhost:5000)**

### 4. Default Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@hms.com` | `admin123` |
| **Receptionist / Staff** | `sarah@hms.com` | `pass123` |
| **Doctor (Cardiology)** | `emily@hms.com` | `doc123` |
| **Doctor (Neurology)** | `james@hms.com` | `doc123` |

---

## 📁 Directory Structure

```
Backend/
  ├── config/
  │   └── config.js              # Environment & application configuration
  ├── controllers/
  │   ├── activityController.js  # Activity logs
  │   ├── aiController.js        # AI medical report diagnostics & chat
  │   ├── appointmentController.js# Appointments & scheduling
  │   ├── authController.js      # Authentication & user sessions
  │   ├── billingController.js   # Invoicing, payments & financial stats
  │   ├── doctorController.js    # Doctor profiles & availability
  │   ├── labController.js       # Laboratory tests & orders
  │   ├── patientController.js   # Patient records & clinical history
  │   ├── prescriptionController.js # Prescriptions & medication tracking
  │   ├── reportController.js    # Analytics, dashboards & revenue metrics
  │   ├── settingsController.js  # Hospital metadata & preferences
  │   ├── syncController.js      # Backup, restore & full data sync
  │   └── wardController.js      # Bed allocation, admit/discharge & wards
  ├── data/
  │   └── hms_database.json      # Persistent database file
  ├── database/
  │   ├── db.js                  # Database manager & CRUD abstraction
  │   └── seedData.js            # Initial realistic MediCare data
  ├── middleware/
  │   ├── authMiddleware.js      # Token parsing & role protection
  │   ├── errorHandler.js        # Global error & 404 handlers
  │   └── logger.js              # HTTP request logger
  ├── routes/
  │   ├── index.js               # Master API router (/api)
  │   └── *.js                   # Modular route declarations
  ├── .env                       # Environment variables
  ├── package.json               # Dependencies and scripts
  ├── server.js                  # Express entry point
  └── test-api.js                # Automated 17-point test suite
```

---

## 📡 API Endpoints Reference

### 1. System Health
- `GET /api/health` — Check server status and uptime

### 2. Authentication (`/api/auth`)
- `POST /api/auth/login` — Sign in (`email`, `password`)
- `POST /api/auth/register` — Register new staff (`name`, `email`, `password`, `role`)
- `GET /api/auth/me` — Get current logged-in user details
- `GET /api/auth/users` — List all registered users (Admin only)

### 3. Patients (`/api/patients`)
- `GET /api/patients` — List patients (supports `?search=`, `?status=`, `?page=`, `?limit=`)
- `GET /api/patients/stats` — Patient statistics (total, active, admitted, appointments today)
- `GET /api/patients/:id` — Get single patient profile
- `GET /api/patients/:id/history` — Get full clinical history (appointments, prescriptions, labs, bills, bed)
- `POST /api/patients` — Register new patient
- `PUT /api/patients/:id` — Update patient record
- `DELETE /api/patients/:id` — Delete patient

### 4. Doctors (`/api/doctors`)
- `GET /api/doctors` — List doctors (supports `?specialty=`, `?status=`, `?search=`)
- `GET /api/doctors/:id` — Doctor profile
- `POST /api/doctors` — Add doctor
- `PUT /api/doctors/:id` — Update doctor profile
- `DELETE /api/doctors/:id` — Remove doctor

### 5. Appointments (`/api/appointments`)
- `GET /api/appointments` — List appointments (supports `?doctorId=`, `?patientId=`, `?date=`, `?status=`)
- `GET /api/appointments/:id` — Appointment details
- `POST /api/appointments` — Schedule appointment (with automatic doctor conflict checking)
- `PUT /api/appointments/:id` — Update appointment
- `PATCH /api/appointments/:id/status` — Update status (`scheduled`, `confirmed`, `completed`, `cancelled`)
- `DELETE /api/appointments/:id` — Cancel / remove appointment

### 6. Prescriptions (`/api/prescriptions`)
- `GET /api/prescriptions` — List prescriptions (supports `?patientId=`, `?doctorId=`)
- `GET /api/prescriptions/:id` — Prescription details
- `POST /api/prescriptions` — Create prescription with medications list
- `PUT /api/prescriptions/:id` — Update prescription
- `DELETE /api/prescriptions/:id` — Delete prescription

### 7. Lab Tests (`/api/labs`)
- `GET /api/labs` — List lab tests (supports `?status=`, `?category=`, `?patientId=`)
- `GET /api/labs/:id` — Lab test details
- `POST /api/labs` — Order new lab test
- `PUT /api/labs/:id` — Update lab test or record test results
- `DELETE /api/labs/:id` — Delete lab test record

### 8. Wards & Rooms (`/api/wards`)
- `GET /api/wards` — List all rooms and beds (supports `?ward=`, `?type=`, `?status=`)
- `GET /api/wards/stats` — Bed occupancy stats (total, occupied, available, occupancy rate)
- `GET /api/wards/:id` — Bed record
- `POST /api/wards` — Add new bed/room
- `POST /api/wards/:id/admit` — Admit patient to bed (`patientId`, `patientName`)
- `POST /api/wards/:id/discharge` — Discharge patient from bed
- `DELETE /api/wards/:id` — Remove bed

### 9. Billing & Invoicing (`/api/billing`)
- `GET /api/billing` — List invoices (supports `?status=`, `?patientId=`, `?search=`)
- `GET /api/billing/stats` — Financial summary (total revenue, pending amounts, invoice counts)
- `GET /api/billing/:id` — Single invoice details
- `POST /api/billing` — Create invoice with line items, tax, and total
- `PATCH /api/billing/:id/pay` — Mark invoice as paid (`paymentMethod`: Cash, Card, Insurance, Online)
- `DELETE /api/billing/:id` — Delete invoice

### 10. Reports & Analytics (`/api/reports`)
- `GET /api/reports/dashboard` — Complete dashboard executive KPI summary
- `GET /api/reports/revenue` — Revenue grouped by month and payment method
- `GET /api/reports/appointments` — Appointment volume by status and specialty
- `GET /api/reports/occupancy` — Ward occupancy breakdowns

### 11. Hospital Settings (`/api/settings`)
- `GET /api/settings` — Get hospital configuration (name, address, emergency contact, currency)
- `PUT /api/settings` — Update hospital configuration

### 12. Activity Logs (`/api/activity`)
- `GET /api/activity` — Retrieve recent activity feed
- `POST /api/activity` — Log a custom activity

### 13. AI Medical Report Diagnostics (`/api/ai`)
- `POST /api/ai/analyze` — Analyze lab report text or OCR; returns biomarkers, diagnosis, severity, and medications in English and Hindi
- `POST /api/ai/chat` — Context-aware follow-up AI medical consultation chat
- `POST /api/ai/save` — Save diagnosis report to patient history
- `GET /api/ai/history` — Get history of saved AI analyses

### 14. Data Synchronization & Backup (`/api/sync`)
- `GET /api/sync` — Complete bulk export of all database tables
- `POST /api/sync` — Batch sync records to a table
- `GET /api/sync/backup` — Downloadable JSON database backup file
- `POST /api/sync/restore` — Restore full database from JSON payload
- `POST /api/sync/reset` — Reset database to original MediCare seed state

---

## 🧪 Testing

Run the automated 17-point test suite:
```bash
cd Backend
npm test
```
All endpoints and workflows are verified automatically.

