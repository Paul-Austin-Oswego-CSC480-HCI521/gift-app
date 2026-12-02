# Deploy the backend to Render

The backend is deployed to Render at `https://gift-app-rppl.onrender.com/gift-app/api`
(health check `/gift-app/api/ping`) and the production frontend on Netlify calls it. The
Render service is owned by [@linthantaung-gif](https://github.com/linthantaung-gif).
The Render image excludes the development `DBTest` endpoint. Local development and the
original Dockerfile are unchanged. The Docker-specific ignore file limits the build
context; do not add secrets to the allowed source inputs. The server is not prewarmed
during image build, so runtime secrets are not needed as Docker build arguments.
Netlify Deploy Previews and branch deploys are not supported against this backend (CORS allows only the production origin).

## Before deploying

- Review the current backend for public development/write endpoints and disable
  those endpoints in the deployed build. Verify authentication and ownership
  checks for protected resources.
- Keep the existing Neon database; use approved synthetic QA data.
- Run `./mvnw test` on the current backend revision.
- Start Docker Desktop and run `docker build -f Dockerfile.render -t gift-app-render .`.
  This image builds the WAR and includes the PostgreSQL driver itself.
- Verify JWT signing/validation on the container; it retains Liberty's local
  HTTPS listener for the existing JWK configuration. Automatically generated
  signing keys may change on restart, invalidating old tokens.

## Create the service

1. Sign in at https://dashboard.render.com/ and connect the GitHub repository.
2. Select **New > Web Service**, choose the reviewed backend branch, and select
   **Docker**. Leave the root directory empty; Dockerfile path is `Dockerfile.render`.
3. Choose a plan explicitly. A free service sleeps when idle and may have too
   little memory for this application; confirm resource usage before QA relies on it.
4. Add private environment values:

   | Name | Value |
   | --- | --- |
   | `POSTGRES_PASSWORD` | Existing Neon password, provided privately |
   | `FRONTEND_ORIGIN` | `https://gift-app-project.netlify.app` |
   | `KEYSTORE_PASSWORD` | A newly generated strong secret |
   | `JWT_ISSUER` | A stable issuer matching token validation; current backend uses `https://gift-app.oswego.edu` |
   | `PORT` | `10000` |

5. Set health check path to `/gift-app/api/ping` and deploy. Confirm it returns
   HTTP 200 without authentication. This is a liveness check, not proof of database readiness.
6. Record the service's assigned HTTPS URL and deployed Git commit. Test with a
   QA account that login sets the `gift_access_token` cookie and protected requests
   accept it. Check database persistence and reject requests without a valid cookie.

The public connection uses managed HTTPS; Render forwards internally over HTTP.
The backend binds to all interfaces on the assigned port. Credentials and keys
must stay in environment settings, never in source files or build arguments.

## Connect Netlify after backend checks pass

1. Check that the `/api/*` redirect in `netlify.toml` points to the Render service's
   HTTPS URL followed by `/gift-app/api/:splat`. The frontend always calls `/api`, so
   no `VITE_API_BASE_URL` setting is needed.
2. Release the cookie-auth backend and frontend together (see
   [cookie authentication](cookie-auth.md)), then rebuild Netlify.
3. Confirm CORS accepts the production frontend origin. Other origins need explicit
   approval and configuration; do not allow all origins.
4. On the deployed site, verify login, failed login, reload, a protected request, and
   logout. In the browser Network tab, requests should go to `/api` on the Netlify origin.
5. Verify there are no HTTP API requests or certificate warnings. Share both URLs,
   build revisions, available workflows, and known limitations with QA.

## References

- [Render Docker deployment](https://render.com/docs/docker)
- [Render web services and HTTPS](https://render.com/docs/web-services)
- [Render free service limits](https://render.com/docs/free)
- [Liberty configuration overrides](https://openliberty.io/docs/latest/reference/config/server-configuration-overview.html)
