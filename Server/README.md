# TransfortHub Server

Node.js (JavaScript) Express 5 REST API backed by MongoDB (Mongoose). Requires Node.js 18 or newer and a MongoDB connection URI.

## Setup

1. From the `Server` directory, install dependencies with `npm install`.
2. Update `.env` with your MongoDB URI and settings (see `.env.example` for documented variables).
3. Sync MongoDB collection indexes with `npm run db:setup` (or `npm run migrate`).
4. Start the API in development watch mode with `npm run dev`, or in production with `npm start`.

The API listens on port `8000` by default. Health check: `GET http://localhost:8000/api/health`.

## Structure

- `server.js`, `app.js`, `router.js`: HTTP lifecycle, Express middleware, and `/api/v1` API mounting
- `config/env.js`, `config/db.js`: Environment configuration and MongoDB connection helpers
- `models/`: Mongoose schemas and models (`Admin`, `Driver`, `Order`, `Session`, `PasswordResetToken`, `Service`, `Upload`, `Attendance`, `Leave`, `ErrorLog`)
- `controllers/`: Request handlers for users, services, and drivers
- `routes/`: Express route definitions (`userRoutes.js`, `serviceRoutes.js`, `driverRoutes.js`, `orderRoutes.js`)
- `middlewares/`: Authentication/RBAC, request logging, 404 handler, and centralized error handler
- `utils/`: Shared error class, async handler, email service, and Cloudinary upload worker
- `scripts/`: MongoDB index setup (`setupDb.js`) and SMTP connectivity diagnostic (`checkSmtpConnectivity.js`)

## API Overview

- **Users (`/api/v1/user`)**: `POST /signup`, `POST /project-managers`, `POST /unit-managers`, `POST /signin`, `POST /signout`, `POST /change-password`, `POST /password-reset/request`, `POST /password-reset/confirm`
- **Services (`/api/v1/services`)**: `GET /`, `POST /` (Admin only)
- **Drivers (`/api/v1/driver`)**: `POST /register`, `GET /documentUploadStatus`, `POST /sendDriverLoginOtp`, `POST /verifyDriverOtp`, `PATCH /updateDriverProfile`, `POST /checkInDriver`, `POST /checkOutDriver`, `GET /getDriverAttendanceHistory`, `POST /applyForLeave`, `GET /getLeaves`, `PATCH /reviewLeave/:leaveId`
- **Order intake (`/api/v1/orders`)**: Unit Managers upload a PDF/XLSX/CSV/image and `assigned_driver_id` to `POST /extractOrderDocument`; that driver is saved on every extracted order in the upload. The Unit Manager reviews/corrects the draft and approves/saves with `POST /approveOrderImport/:importId`; approval keeps the upload-time assignment. This is the final approval; no second approval is required. `GET /listOrderImports` lists imports; `GET /getOrderImport/:importId` reloads one. `GET /getDriverOrders` is for authenticated drivers and returns only orders assigned to that driver. Admin and Project Manager accounts can view the import queue.

The order parser supports spreadsheets with recognizable Order ID, Pickup Location, and Drop Location headers, searchable PDFs with labeled order fields, and PNG/JPG/WEBP/TIFF images using English OCR. Original uploaded bytes are processed in memory; the database stores the source file name/hash and extracted order data, including pickup and drop locations. Orders remain drafts until the Unit Manager approves and saves them, then the import and its orders are marked `APPROVED`.
