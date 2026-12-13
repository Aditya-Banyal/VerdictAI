# VerdictAI: what changed

## Do these first
1. **Rotate your secrets.** The zip you shared contained a real `.env` (MongoDB Atlas user/password and JWT secret). Treat them as exposed: change the Atlas DB password and generate a new `JWT_SECRET`
   (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`). Keep `.env` out of git and out of zips.
2. **Add the database name to `MONGO_URI`** (`...mongodb.net/verdictai`). Yours ended in `/`, so everything was stored in MongoDB's default `test` database. Existing data stays in `test`.
3. `cd verdict-ai-backend/backend && npm install` (multer is upgraded 1.x -> 2.x, 1.x has published security advisories).
4. Start: backend `npm run dev`, frontend `npm run dev`. Copy `frontend/.env.example` to `.env` only if your API is not on `localhost:5000`.
5. With the backend running: `npm run test:api` (integration test against your real MongoDB). `npm test` runs the DB-free tests.

## Frontend: now actually connected
- `src/api.js`: one API client. Sends the token, handles 401 globally, turns network failures into a readable message, `apiBlob()` for files.
- `src/context/AuthContext.jsx` (new): login / register / logout; on page load the stored token is verified with `GET /auth/me`.
- `ProtectedRoute` really protects (validates session, redirects to `/login`, returns the user to the page they wanted). `GuestRoute` keeps signed-in users off login/register.
- Login / Register call the backend and show server errors. "Remember me" = token in `localStorage` (30 days); otherwise `sessionStorage` (1 day, gone when the browser closes).
- Sign out actually signs out (it was just a link before). Navbar/Sidebar show the real user.
- Dashboard, Documents (search, delete), History (filters, clear), Upload (real multipart upload), Settings (profile, toggles saved, change password) and Workspace all use real data.
- Workspace: shows the real file (PDF/PNG/JPG via an authenticated blob URL; Word files get a download card), loads and saves the chat, working Copy and New chat, `/workspace/:id` routes.
- Fixed: the drag-over highlight on Upload never showed (wrong CSS class).
- Removed because there was no backend behind them: fake page thumbnails/zoom for PDFs (the browser's PDF viewer has its own), the Save-answer button, the search button, hard-coded sample data. Email is read-only in Settings.

## Backend: review findings and fixes
**Authentication / sessions**
- JWT verification pinned to HS256; DB errors are no longer reported as "401".
- New `PUT /auth/password`: verifies current password, invalidates every older token (`passwordChangedAt`), returns a fresh token with the same lifetime.
- New `PUT /auth/profile`.
- Login no longer reveals unknown emails by timing; inputs must be strings (object payloads used to cause 500s); email format, name length and 72-byte bcrypt limit validated.
- Rate limit on login/register/password (20 per 15 min per IP, `AUTH_RATE_MAX`).
- Startup refuses to run without `JWT_SECRET` (min 32 chars) / `MONGO_URI`.
- Known limitation: JWTs are stateless, so "sign out" forgets the token on that device only. A stolen token works until it expires or the password is changed.

**Authorization**: the ownership checks were already correct (other users get 404). Roles are read from the database, never from the token or request body. Verified with tests.

**Multer / uploads**
- File content is checked (PDF/PNG/JPEG/DOC/DOCX signatures), not just the client-supplied MIME type; empty files rejected.
- Stored extension comes from the verified type, not from the user's file name; names are cleaned (path parts stripped, UTF-8 names such as Hindi file names restored).
- Orphan files are deleted when validation or the DB write fails; per-user storage quota (`STORAGE_LIMIT_MB`, default 1 GB).
- Upload directory no longer depends on the folder you start the server from.
- Downloads send `nosniff`, a safe `Content-Disposition`, and never leak server paths in errors. `storedName` is no longer sent to the browser.

**MongoDB / Mongoose**
- `sanitizeFilter` enabled globally, and query-string operator injection (`?type[$ne]=x`) is rejected.
- Indexes added for the real queries (documents/history by user + date, messages by document).
- Connection warns when you are on the default `test` db, graceful shutdown.
- New: `GET /api/stats` (dashboard), `DELETE /documents/:id/messages` (new chat), history `?type=a,b`.
- CORS limited to `CLIENT_URL` (comma-separated list allowed), JSON body limit, `nosniff`/`no-store` headers.

## Still a stub
`askQuestion` returns a placeholder answer and documents stay in "Processing": the AI/RAG pipeline is not part of this change.
