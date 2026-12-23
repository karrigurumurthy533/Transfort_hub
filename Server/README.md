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
- `models/`: Mongoose schemas and models (`Admin`, `Driver`, `Order`, `Session`, `PasswordResetToken`, `Service`, `Upload`, `Attendance`, `Leave`, `ErrorLog`, `Transaction`)
- `controllers/`: Request handlers for users, services, and drivers
- `routes/`: Express route definitions (`userRoutes.js`, `serviceRoutes.js`, `driverRoutes.js`, `orderRoutes.js`)
- `middlewares/`: Authentication/RBAC, request logging, 404 handler, and centralized error handler
- `utils/`: Shared error class, async handler, email service, and Cloudinary upload worker
- `scripts/`: MongoDB index setup (`setupDb.js`) and SMTP connectivity diagnostic (`checkSmtpConnectivity.js`)

Run `npm run migrate:salary-payouts-to-transactions` once after upgrading to copy existing salary payout records into the `transactions` collection.

## API Overview

- **Users (`/api/v1/user`)**: `POST /signup`, `POST /project-managers`, `POST /unit-managers`, `POST /signin`, `POST /signout`, `POST /change-password`, `POST /password-reset/request`, `POST /password-reset/confirm`
- **Services (`/api/v1/services`)**: `GET /`, `POST /` (Admin only)
- **Drivers (`/api/v1/driver`)**: `POST /register`, `GET /documentUploadStatus`, `POST /sendDriverLoginOtp`, `POST /verifyDriverOtp`, `PATCH /updateDriverProfile`, `POST /checkInDriver`, `POST /checkOutDriver`, `GET /getDriverAttendanceHistory`, `POST /applyForLeave`, `GET /getLeaves`, `PATCH /reviewLeave/:leaveId`
- **Order intake (`/api/v1/orders`)**: Unit Managers upload a PDF/XLSX/CSV/image and `assigned_driver_id` to `POST /extractOrderDocument`; that driver is saved on every extracted order in the upload. The Unit Manager reviews/corrects the draft and approves/saves with `POST /approveOrderImport/:importId`; approval keeps the upload-time assignment. This is the final approval; no second approval is required. `GET /listOrderImports` lists imports; `GET /getOrderImport/:importId` reloads one. `GET /getDriverOrders` is for authenticated drivers and returns only orders assigned to that driver. Admin and Project Manager accounts can view the import queue.

## Live tracking

- Drivers start an assigned delivery through the authenticated Socket.IO events `driver:tracking:start`, `driver:location`, and `driver:tracking:stop`. The server verifies the session, assignment, active order state, and GPS coordinates before broadcasting updates in that ride's room.
- `GET /api/v1/tracking/active` is admin-only. Admin clients join active ride rooms with `ride:join`; each room is checked against the active order before subscription.
- Latest GPS fixes and breadcrumb history are stored in MongoDB. Mongo TTL indexes expire both after 24 hours. Run `npm run db:setup` after deploying to create/sync the location indexes.
- Order CSV/XLSX imports can include `pickup_latitude`, `pickup_longitude`, `drop_latitude`, and `drop_longitude` columns. Address text remains usable without coordinates; pickup/drop markers and direct-distance values require coordinates. No routing provider is configured, so the displayed line is the recorded driver path and there is no ETA.

The order parser supports spreadsheets with recognizable Order ID, Pickup Location, and Drop Location headers, searchable PDFs with labeled order fields, and PNG/JPG/WEBP/TIFF images using English OCR. Original uploaded bytes are processed in memory; the database stores the source file name/hash and extracted order data, including pickup and drop locations. Orders remain drafts until the Unit Manager approves and saves them, then the import and its orders are marked `APPROVED`.
