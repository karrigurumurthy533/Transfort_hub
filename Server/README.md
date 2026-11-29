# TransfortHub Server

TypeScript Express 5 REST API backed by PostgreSQL. Requires Node.js 18 or newer and PostgreSQL.

## Setup

1. From this directory, install dependencies with `npm install`.
2. Update `.env` with your local PostgreSQL credentials. `.env.example` documents settings; `.env` is ignored by Git.
3. Create the database named by `DB_NAME` (default: `transforthub`).
4. Apply migrations with `npm run migrate`.
5. Start the API with `npm run dev` or build and run with `npm run build` followed by `npm start`.

The API listens on port `8000` by default. Health check: `GET http://localhost:8000/api/health`.

The two creation-only SQL migrations create the users/session schema and the error logs table. Run `npm run migrate` to apply them.

## Structure

- `app.ts`, `server.ts`: Express configuration and HTTP lifecycle
- `middlewares/`, `utils/`: shared request/error helpers
- `config/db.ts`: PostgreSQL connection pool
- `migrations/`: ordered creation-only SQL migration files
- `scripts/`: TypeScript migration command
## User APIs

All user endpoints are mounted under `/api/v1/user`:

- `POST /signup`: body fields include `full_name`, `email`, `password`, and `role` (`Admin`, `PM`, `UM`, or `Driver`). Optional fields: `user_code`, `gender`, `mobile_number`, `full_address`, `document_proofs`.
- `POST /signin`: body fields `email` and `password`. Returns a bearer access token.
- `POST /signout`: send `Authorization: Bearer <access_token>` to revoke the active session.

The first admin can sign up. A signed-in admin is required to create subsequent Admin, PM, UM, or Driver accounts. Passwords are stored as scrypt hashes, and JWT access tokens are signed with `JWT_SECRET`; their SHA-256 hashes are stored in the sessions table so sign-out can revoke them.

