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

## Salary payout index rollout

The payout API requires the `uniq_driver_salary_period` unique index before it is enabled for writes. Keep payout creation disabled while applying this rollout.

1. Take and verify a restorable MongoDB backup before deployment.
2. Deploy the code and run `npm run migrate:salary-period-index` in a controlled maintenance window. This command is intentionally separate from startup and `db:setup`.
3. Review every duplicate group or invalid record reported by the migration. Reconcile these records manually against Razorpay and payroll records. Do not delete or merge records without an approved reconciliation decision.
4. Rerun the migration after reconciliation. It is safe to rerun; it backfills canonical UTC `YYYY-MM` periods and creates the unique index only when there are no duplicate driver-period groups.
5. Verify the `uniq_driver_salary_period` index is unique and has the expected partial filter before reopening payout writes.
6. Verify the `provider_event_id` unique index on the payout webhook event collection. Review the regular setup script's index-sync behavior before running it.

If rollout must be rolled back, disable payout writes, preserve both transaction and webhook-event collections, and restore the pre-rollout backup only through the approved database recovery procedure. Do not drop the unique index or delete payout records as an application rollback shortcut. New application code depends on the index for race-safe salary-period uniqueness.

The migration is not run automatically by application startup, `npm run migrate`, or this change.

## Structured logging and system log access

The API writes structured events to separate MongoDB collections: `application_logs`, the existing ErrorLog collection (retained for compatibility), the existing AuditLog collection, and `access_logs`. New records include a generated log ID, severity, UTC timestamp, service/environment, and request/correlation context where available. Request and correlation IDs are returned in `x-request-id` and `x-correlation-id`; incoming values are accepted only when they match a bounded safe character set. Request bodies and query strings are not captured.

Application and access log writes are best-effort so observability failures do not break API operations. Financial audit calls can opt into `throwOnFailure: true`; payout operations already require successful audit persistence. The administrator-only `GET /api/v1/system-logs` endpoint supports date, environment, severity, event search, request/correlation ID filters and pagination. It does not expose stack traces and has no update/delete routes. The API enforces the `admin` role; hiding the page from other roles is a UI convenience only.

The `setupDb.js` model index synchronization includes the new log collections and indexes. Do not run it automatically in production: review the index plan and use the approved database rollout. Existing audit and error records remain in their established collections. Confirm actual collection names, indexes, MongoDB privileges, and index impact before rollout. No retention or archival deletion is automated; define an approved retention, backup, and archive policy before production scale. For multi-instance deployments, forward sanitized logs to a durable centralized log platform and alert on database write failures.
