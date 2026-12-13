# VerdictAI backend
1. cd backend && npm install
2. Edit .env (MONGO_URI, JWT_SECRET)
3. npm run dev
4. Make an admin: in Atlas/mongosh set role:"admin" on your user document.
Frontend files: frontend-api.js -> src/api.js, frontend-ProtectedRoute.jsx -> src/components/ProtectedRoute.jsx
