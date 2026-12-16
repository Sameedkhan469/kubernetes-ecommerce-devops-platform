# SameedOps User Service

The User Service owns customer registration, login, profile information and saved delivery addresses.

## How login works

This service uses **server-side sessions**, not JWT.

1. The customer submits an email and password.
2. The service checks the password against the bcrypt hash stored in PostgreSQL.
3. On success, the server creates a session record in PostgreSQL.
4. The browser receives an HTTP-only session cookie. JavaScript running in the browser cannot read this cookie.
5. Later requests include the cookie automatically; the service uses it to identify the customer.

The password itself is never stored. The session cookie is not a password and does not contain the customer's profile.

## Endpoints

All routes are exposed through the API Gateway under `/api/users`.

| Method | Path | Purpose | Login required |
|---|---|---|---|
| POST | `/api/users/register` | Create an account | No |
| POST | `/api/users/login` | Start a session | No |
| POST | `/api/users/logout` | End the session | No |
| GET | `/api/users/me` | Read the logged-in profile | Yes |
| PATCH | `/api/users/me` | Update profile name/phone | Yes |
| GET | `/api/users/addresses` | List saved addresses | Yes |
| POST | `/api/users/addresses` | Add an address | Yes |
| PUT | `/api/users/addresses/:id` | Update an address | Yes |
| PATCH | `/api/users/addresses/:id/default` | Set the default address | Yes |
| DELETE | `/api/users/addresses/:id` | Delete an address | Yes |

For browser requests, the frontend must use `credentials: 'include'` so the session cookie is sent and received.

## Run locally

From the `backend/` directory:

```bash
npm install
npm run dev:user
```

The service uses the shared `backend/.env` file and listens on port 4001. Its health endpoint is `http://localhost:4001/health`.

The first startup creates the `user_service` PostgreSQL schema, customer and address tables, plus the PostgreSQL-backed session table. These creation statements are safe to run again.

## Security notes

- Passwords are hashed with bcrypt.
- SQL queries use parameters.
- Input is validated before it reaches SQL.
- Login attempts are rate-limited.
- Session cookies are HTTP-only and use secure cookies in production.
- Set a private `SESSION_SECRET` of at least 32 characters in `backend/.env`.
- Configure HTTPS before production use. Add CSRF protection and an explicit session-expiration/logout policy before public production deployment.
