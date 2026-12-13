# VerdictAI

VerdictAI is a document-focused web application with a React/Vite frontend and an Express/MongoDB backend.

## Requirements

- Node.js 20.19 or newer
- MongoDB connection string

## Run locally

Start the backend:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Set `MONGO_URI` and a unique `JWT_SECRET` of at least 32 characters in `backend/.env`, then run:

```powershell
npm test
npm run dev
```

In another terminal, start the frontend:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

The frontend defaults to the API at `http://localhost:5000/api`. Set `VITE_API_URL` in `frontend/.env` to change it. Configure `CLIENT_URL` in the backend environment if the frontend uses a different origin.

## Checks

- Backend unit tests: `cd backend; npm test`
- Frontend production build: `cd frontend; npm run build`
- Frontend lint: `cd frontend; npm run lint`

The AI question-answering pipeline is currently a placeholder; see [CHANGES.md](./CHANGES.md) for implementation details and known limitations.

## Sensitive files

Never commit `.env` files or real user uploads. Use the checked-in `.env.example` files as templates; local environment files and uploaded documents are ignored by Git.
