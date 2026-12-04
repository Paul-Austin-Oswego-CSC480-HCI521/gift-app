# API expectations (Frontend → Backend)

This is what the Frontend expects from the Open Liberty backend, and what the backend currently provides. It's **expectations plus a snapshot of today's behavior, not a finalized contract**; resource shapes are defined by the entity and resource classes under `src/main/java/edu/oswego/csc480/`, so check them before relying on a detail here. Update this doc when endpoints or shapes change.

## Environments

| Environment | Frontend | Backend API base URL |
| --- | --- | --- |
| Local | `http://localhost:5173` (`npm run dev`) | `http://localhost:9080/gift-app/api` (`mvn liberty:dev`) |
| Production | `https://gift-app-project.netlify.app` (Netlify) | `https://gift-app-rppl.onrender.com/gift-app/api` (Render) |
| Netlify Deploy Preview | `https://deploy-preview-<n>--gift-app-project.netlify.app` | Not supported: the backend's CORS allows only the production origin |

All API paths are under the `/gift-app` context root and the `/api` JAX-RS application path. For example the health check is `GET /gift-app/api/ping`.

## Two servers, one browser origin

The frontend is a decoupled SPA served separately from Open Liberty. The browser calls `/api` on the frontend's own origin (`src/api/client.js`), and the dev server or Netlify forwards the request to the backend. This keeps the `SameSite=Strict` login cookie same-site.

- **Local CORS:** the Maven build sets `cors.allowed.domain` to `http://localhost:5173` (the Vite dev origin) in `pom.xml`.
- **Production CORS:** Render's `FRONTEND_ORIGIN` environment variable is the single allowed origin (the production Netlify URL, no trailing slash). Liberty's `cors` element in `server.xml` reads it through `cors.allowed.domain`. Netlify Deploy Previews and branch deploys have other origins, so do not rely on them for API calls. Do not allow all origins. See the [ADR: Deployment Target](../../../../wiki/ADR-Deployment-Target).
- **Local development:** requests go to the same origin under `/api`. Vite forwards them to `http://localhost:9080/gift-app/api`, even when a local `.env` still contains the old direct API URL.
- **Production routing:** the `/api/*` redirect in `/netlify.toml` proxies to `https://gift-app-rppl.onrender.com/gift-app/api/*`. `VITE_API_BASE_URL` is not read by the frontend.

## Auth

The frontend signs in once, and the browser sends the JWT cookie on later requests. See [cookie authentication](../../docs/cookie-auth.md).

`POST /auth/login` with JSON `{ "email": "...", "password": "..." }` returns:

- `200` with `{ "userId": <number> }`, and the JWT in the `gift_access_token` cookie (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`)
- `400` with `{ "message": "Email and password are required." }`
- `401` with `{ "message": "Invalid email or password." }`

`POST /auth/logout` returns `204` and clears the cookie.

`POST /auth/signup` with JSON `{ "firstName": "...", "surname": "...", "email": "...", "password": "..." }` creates an account and returns:

- `201` with `{ "userId": <number> }`, and the same `gift_access_token` cookie as login. The frontend keeps the `userId` and goes to `/quick-preferences`.
- `400` with an empty body when a field is missing or blank, or the password fails the password rules
- `409` with an empty body when the email is already in use

- `/auth/login`, `/auth/signup`, `/auth/logout` and `/ping` are public. The `/user/...` resources are intended to require a valid token with the `user` role.
- Scripts cannot read the cookie. `src/auth/token-store.js` keeps only the `userId` in `sessionStorage`, and `src/auth/require-auth.js` checks the session with a protected request.
- The login page ignores "remember me" until the backend supports persistent sessions.
- Tokens are signed with Liberty's auto-generated keys, so a backend restart or redeploy invalidates existing tokens and users must log in again. The issuer comes from the `jwt.issuer` setting (`JWT_ISSUER` on Render).
- `src/api/client.js` (`apiFetch`) sends same-origin cookies, and throws an `Error` with a `status` property on non-2xx responses.

## Endpoints that exist today

These are the JAX-RS resources in the backend (all JSON in and out); see the classes for request and response bodies.

| Path | Methods | Purpose |
| --- | --- | --- |
| `/ping` | GET | Health check; returns `{ "status": "OK" }`. Public. |
| `/auth/login` | POST | Email/password login. Public. |
| `/auth/signup` | POST | Create an account and sign in (cookie pending, see Auth above). Public. |
| `/auth/logout` | POST | Clear the login cookie. Public. |
| `/user/{id}` | GET, PUT, DELETE | Users. Accounts are created through `/auth/signup`, which strips spaces around the email. There is no endpoint that lists users. `PUT` changes only `firstName`, `surname`, `email` and `username`, and only those sent. |
| `/user/{uid}/preferences` | GET, POST, PUT, DELETE | The user's own preferences (a `UserAttribute` record: sizes, favorites, likes and dislikes). The frontend treats it as one record per user and there is no `{aid}` in the path, but the database does not enforce that (see the backend tickets). |
| `/user/{uid}/wished_items[/{wid}]` | `/wished_items`: GET, POST; `/wished_items/{wid}`: PUT, DELETE | The user's wishlist items (`giftName`, `value`, `priority`, `status: { stage }`). `PUT` replaces the item, so send every field. |
| `/user/{uid}/person[/{pid}]` | GET, POST, PUT, DELETE | People the user gives gifts to. `POST` needs a non-blank `firstName` and `lastName`, otherwise 400. |
| `/user/{uid}/person/{pid}/attributes[/{aid}]` | `/attributes`: GET, POST; `/attributes/{aid}`: PUT, DELETE | A person's attributes |
| `/user/{uid}/gift[/{gid}]`, `/user/{uid}/gift/person/{pid}` | `/gift`: GET, DELETE (all); `/gift/{gid}`: GET, PUT, DELETE; `/gift/person/{pid}`: GET, POST, DELETE | Gifts, directly or per person. Gifts are created per person with `POST /gift/person/{pid}`. `POST` needs a non-blank `name` and `type` and a `status`, otherwise 400. A gift has an optional `price` (number), which `PUT` keeps when it is left out. A gift has no `priority` field yet (wishlist items do). |
| `/user/{uid}/gift/{gid}/status` | GET, POST, PUT | A gift's status (no DELETE) |
| `/user/{uid}/gift/{gid}/occasion` | GET, POST, PUT, DELETE | A gift's occasion |

The `/db` development endpoint exists only in local builds; the production image removes it.

## Safe retries (`Idempotency-Key`)

A `POST` under `/user/...` may carry an `Idempotency-Key` header (up to 128 characters). The backend
(`IdempotencyFilter`) runs it once per user, path and key:

- a repeat after success returns the first status and body again and creates nothing;
- a repeat while the first is still running returns `409`;
- a failed request is forgotten, so it can be retried.

The client must use a new key when the body changes. `src/api/idempotency.js` (`postOnce`) does this,
and all person, gift and wish list creates go through it. Keys are kept in server memory for 10
minutes, so protection does not survive a backend restart or redeploy, a page reload (the page forgets
its key), or more than one server instance.

## Request/response shape

- JSON in, JSON out.
- Login errors use `{ "message": "..." }` with a real HTTP status. Other resources do not yet share one error shape; prefer the HTTP status code and treat bodies as optional until Backend standardizes this.
- Resource shapes (gift, person, user, and so on) come from the entity classes and the database schema ([ADR: Database](../../../../wiki/ADR-Database)), which is Backend's call in coordination with Requirements.
- The UI shows a status as `Wanted` or `Received`; `src/api/gift-status.js` translates to and from the backend's `stage` (`updated` or `purchased`).
- Pages and the wishlist API (`src/api/wishlist.js`) read the signed-in user's ID from `getUserId()` in `src/auth/token-store.js`, which login and signup fill from the `userId` in the response.

## Questions / coordination

Ping in `#full-stack` or open a discussion if something here doesn't match what Backend is actually building — this doc should track reality, not the other way around.
