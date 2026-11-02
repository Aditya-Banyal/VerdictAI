# VerdictAI

**VerdictAI** is a document-focused legal workspace designed to help
users organize legal documents and work with them through a secure web
application. The current version provides the application interface,
user accounts, document upload and management, document
viewing/downloading, and saved question-and-answer history.

> **Current implementation status:** The frontend and Express/MongoDB
> backend are connected. Authentication, authorization, file handling,
> and document/chat persistence are implemented. The AI
> question-answering and Retrieval-Augmented Generation (RAG) pipeline
> is **not implemented yet**; the current chat endpoint returns a
> placeholder response. RAG is listed below as planned future work, not
> as an existing feature.

------------------------------------------------------------------------

## Table of Contents

-   [Project Overview](#project-overview)
-   [Current Features](#current-features)
-   [Technology Stack](#technology-stack)
-   [Project Structure](#project-structure)
-   [Application Architecture](#application-architecture)
-   [Getting Started](#getting-started)
-   [Environment Configuration](#environment-configuration)
-   [Available API Routes](#available-api-routes)
-   [Security and Data Handling](#security-and-data-handling)
-   [Current Limitations](#current-limitations)
-   [Future Scope and Roadmap](#future-scope-and-roadmap)
-   [Testing](#testing)

------------------------------------------------------------------------

## Project Overview

VerdictAI is being developed as a legal-document assistance platform. It
gives a user a private workspace in which they can upload and manage
documents, open a document workspace, and submit questions associated
with a document.

The project currently focuses on establishing the full-stack foundation:

1.  A React-based user interface.
2.  A Node.js and Express REST API.
3.  MongoDB persistence through Mongoose.
4.  JWT-based authentication and role-based authorization.
5.  Secure document upload and per-user document access.
6.  Persistent document records and chat-message records.

The next major development phase is to connect an AI/RAG service so that
answers are generated from the contents of uploaded documents and can be
supported by relevant source passages.

## Current Features

The following describes functionality present in the current project
code.

### Frontend

-   Public landing, About, and Pricing pages.
-   User registration and login screens connected to the backend.
-   Authentication state managed through a React context.
-   Protected application routes; unauthenticated users are redirected
    to login.
-   Dashboard displaying user-specific application data.
-   Document listing, search/filtering, and deletion.
-   Document upload through a multipart form.
-   Workspace for an individual document.
-   PDF, PNG, and JPG preview using an authenticated request and a
    temporary browser Blob URL.
-   Download support for uploaded files; Word documents are offered as
    downloads rather than embedded previews.
-   Chat interface that loads and stores messages for a document.
-   History page with filtering and clear-history functionality.
-   Settings for profile details, preferences, and password changes.
-   API client that attaches the authentication token and handles API
    errors.

**Note:** The Pricing page currently displays demonstration pricing. It
explicitly does not implement real payments or subscriptions.

### Backend

-   REST API built with Express.
-   User registration and login.
-   Password hashing using `bcryptjs`.
-   JWT creation and verification.
-   Authentication middleware (`protect`) and role-based authorization
    middleware (`authorize`).
-   Admin-only user listing route.
-   MongoDB connection using Mongoose.
-   Mongoose models for users, documents, and messages, along with
    supporting application models.
-   Document upload using Multer.
-   Upload validation for supported file types, file size, and file
    signatures.
-   Per-user document storage quota.
-   User-scoped document listing and document ownership checks.
-   Authenticated document download and deletion.
-   Persistent document-associated chat messages.
-   Request rate limiting for sensitive authentication operations.
-   CORS configuration and basic response security headers.
-   API health-check endpoint.

### Supported Upload Types

The upload middleware currently allows:

-   PDF
-   DOC
-   DOCX
-   PNG
-   JPEG/JPG

The configured maximum file size is **10 MB per file**. The upload
middleware accepts one file per upload request.

------------------------------------------------------------------------

## Technology Stack

  Layer               Technologies
  ------------------- --------------------------------------------------
  Frontend            React 19, React Router, Vite
  Styling and UI      Bootstrap 5, Bootstrap Icons, custom CSS
  Backend             Node.js, Express 4
  Database            MongoDB, Mongoose
  Authentication      JSON Web Tokens (JWT)
  Password security   bcryptjs
  File upload         Multer 2
  Development tools   Nodemon, Oxlint
  Planned AI layer    Python-based RAG service (future implementation)

------------------------------------------------------------------------

## Project Structure

``` text
verdict-ai/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── AppLayout.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── lib/
│   │   │   └── format.js
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── About.jsx
│   │   │   ├── Pricing.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Document.jsx
│   │   │   ├── Upload.jsx
│   │   │   ├── Workspace.jsx
│   │   │   ├── History.jsx
│   │   │   └── Settings.jsx
│   │   ├── api.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
│
└── verdict-ai-backend/
    └── backend/
        ├── src/
        │   ├── config/
        │   │   └── db.js
        │   ├── controllers/
        │   │   ├── authController.js
        │   │   ├── documentController.js
        │   │   └── ...
        │   ├── middleware/
        │   │   ├── auth.js
        │   │   ├── upload.js
        │   │   └── ...
        │   ├── models/
        │   │   ├── User.js
        │   │   ├── Document.js
        │   │   ├── Message.js
        │   │   └── ...
        │   ├── routes/
        │   │   ├── auth.js
        │   │   ├── documents.js
        │   │   ├── history.js
        │   │   ├── settings.js
        │   │   ├── stats.js
        │   │   └── admin.js
        │   ├── app.js
        │   └── utils.js
        ├── uploads/
        ├── .env.example
        ├── server.js
        └── package.json
```

------------------------------------------------------------------------

## Application Architecture

At the current stage, the application follows this flow:

``` text
                 VERDICTAI - CURRENT FLOW

        User
         |
         v
   React Frontend
         |
         | HTTP requests (REST API)
         v
   Express Backend
         |
         +------------------------------+
         |                              |
         v                              v
   Authentication                 Document Routes
   and Authorization                    |
         |                              v
         |                         Multer Upload
         |                              |
         |                              v
         |                       File Validation
         |                              |
         |                              v
         |                       Local Upload Storage
         |                              |
         +---------------+--------------+
                         |
                         v
                    MongoDB
             (Users, Documents, Messages)
```

### Authentication flow

1.  A user registers or logs in through the React frontend.
2.  The backend validates the submitted details.
3.  The password is checked or stored using bcrypt hashing.
4.  The backend issues a JWT.
5.  The frontend stores the token according to the selected session
    option and sends it with protected API requests.
6.  The `protect` middleware verifies the token and loads the
    corresponding user.
7.  The backend checks document ownership before allowing access to that
    user's document resources.

### Document upload flow

1.  The authenticated user selects a supported file.
2.  The frontend sends the file as multipart form data.
3.  The document route applies the Multer upload middleware.
4.  The middleware checks file size, allowed type, and file signature.
5.  The validated file is stored in the backend's uploads directory.
6.  The document controller creates a document record in MongoDB with an
    initial `Processing` status.
7.  The document becomes available in the user's document list and
    workspace.

**Current boundary:** Uploading a document does not yet extract its
text, create embeddings, or index it in a vector database.

### Current question flow

1.  The user opens a document workspace and submits a question.
2.  The backend checks that the document belongs to the authenticated
    user.
3.  The user's message is saved in MongoDB.
4.  The current controller returns a placeholder AI response and saves
    that response.

The real document-grounded answer generation step is planned for the RAG
phase.

------------------------------------------------------------------------

## Getting Started

### Prerequisites

Install the following before running the project:

-   Node.js 18 or later
-   npm
-   MongoDB database (local MongoDB or MongoDB Atlas)
-   Git (optional, for cloning/version control)

### 1. Get the project

Extract or clone the project, then open the project directory.

### 2. Configure and run the backend

Open a terminal:

``` bash
cd verdict-ai-backend/backend
npm install
```

Create a `.env` file in the backend directory using `.env.example` as a
reference.

Example:

``` env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/verdictai
JWT_SECRET=replace_with_a_long_random_secret_of_at_least_32_characters
CLIENT_URL=http://localhost:5173
```

For MongoDB Atlas, use the connection string supplied by Atlas and
include the database name (for example, `/verdictai`) in the URI.

Start the backend in development mode:

``` bash
npm run dev
```

The API will normally be available at:

``` text
http://localhost:5000
```

Health check:

``` text
http://localhost:5000/api/health
```

### 3. Configure and run the frontend

Open a second terminal:

``` bash
cd frontend
npm install
```

Create a `.env` file in the frontend directory:

``` env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

``` bash
npm run dev
```

Vite will print the local development URL, normally:

``` text
http://localhost:5173
```

### 4. Create an administrator (optional)

The admin route requires a user whose MongoDB `role` field is set to
`admin`. After registering the intended administrator account, update
that user's document in MongoDB:

``` javascript
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```

Use the actual email address of the account you registered. Do not
expose administrator privileges through a frontend-only setting.

------------------------------------------------------------------------

## Environment Configuration

### Backend (`verdict-ai-backend/backend/.env`)

  -----------------------------------------------------------------------
  Variable                            Purpose
  ----------------------------------- -----------------------------------
  `PORT`                              Port on which the Express server
                                      listens; default example is `5000`.

  `MONGO_URI`                         MongoDB connection URI. Include the
                                      intended database name.

  `JWT_SECRET`                        Secret used to sign and verify
                                      JWTs. Must be at least 32
                                      characters.

  `CLIENT_URL`                        Allowed frontend origin; multiple
                                      comma-separated origins can be
                                      configured.

  `STORAGE_LIMIT_MB`                  Optional per-user document storage
                                      quota in MB; default is 1024 MB.

  `AUTH_RATE_MAX`                     Optional authentication-attempt
                                      limit per IP per 15-minute window;
                                      default is 20.

  `TRUST_PROXY`                       Optional proxy setting for
                                      deployments behind a reverse proxy
                                      or hosting platform.
  -----------------------------------------------------------------------

### Frontend (`frontend/.env`)

  -----------------------------------------------------------------------
  Variable                            Purpose
  ----------------------------------- -----------------------------------
  `VITE_API_URL`                      Base URL of the backend API;
                                      normally
                                      `http://localhost:5000/api`.

  -----------------------------------------------------------------------

Never commit real `.env` files, database credentials, or JWT secrets to
source control. Use `.env.example` for placeholders.

------------------------------------------------------------------------

## Available API Routes

The API is mounted under `/api`.

  -------------------------------------------------------------------------------------
  Area              Method            Route                           Purpose
  ----------------- ----------------- ------------------------------- -----------------
  Health            GET               `/api/health`                   Check whether the
                                                                      backend is
                                                                      responding.

  Authentication    POST              `/api/auth/register`            Register a user.

  Authentication    POST              `/api/auth/login`               Log in and
                                                                      receive a token.

  Authentication    GET               `/api/auth/me`                  Get the
                                                                      authenticated
                                                                      user's profile.

  Authentication    PUT               `/api/auth/profile`             Update profile
                                                                      details.

  Authentication    PUT               `/api/auth/password`            Change the
                                                                      account password.

  Documents         GET               `/api/documents`                List the
                                                                      authenticated
                                                                      user's documents.

  Documents         POST              `/api/documents`                Upload a
                                                                      document.

  Documents         GET               `/api/documents/:id`            Get a document
                                                                      owned by the
                                                                      user.

  Documents         DELETE            `/api/documents/:id`            Delete a document
                                                                      owned by the
                                                                      user.

  Documents         GET               `/api/documents/:id/file`       Download the
                                                                      document file.

  Messages          GET               `/api/documents/:id/messages`   Get chat messages
                                                                      for a document.

  Messages          DELETE            `/api/documents/:id/messages`   Clear the
                                                                      document's chat
                                                                      history.

  Questions         POST              `/api/documents/:id/ask`        Submit a question
                                                                      (currently
                                                                      placeholder
                                                                      response).

  History           GET               `/api/history`                  Get user history.

  History           DELETE            `/api/history`                  Clear user
                                                                      history.

  Statistics        GET               `/api/stats`                    Get dashboard
                                                                      statistics.

  Settings          Mounted           `/api/settings`                 User settings
                                                                      endpoints.

  Admin             GET               `/api/admin/users`              List users; admin
                                                                      role required.
  -------------------------------------------------------------------------------------

Protected endpoints require a bearer token:

``` http
Authorization: Bearer <JWT>
```

------------------------------------------------------------------------

## Security and Data Handling

Security controls currently present in the code include:

-   Passwords are hashed with bcryptjs rather than stored as plain text.
-   JWT verification is restricted to the HS256 algorithm.
-   The backend checks the token against the current user record.
-   Password changes invalidate older tokens using the password-change
    timestamp.
-   Admin endpoints require both authentication and the `admin` role.
-   Document operations are scoped to the authenticated owner. A user
    cannot access another user's document simply by changing the
    document ID.
-   Multer restricts file count, file size, and accepted file types.
-   File signatures are checked in addition to the client-provided MIME
    type.
-   Upload names are sanitized and stored filenames are generated by the
    backend.
-   Authentication operations are rate-limited.
-   CORS is restricted to configured frontend origins.
-   Response headers include `nosniff` and `no-store` protections.

**Deployment note:** JWTs are stateless in the current implementation.
Logging out removes the token from the browser, but a copied token can
remain usable until it expires or is invalidated by a password change.
Production deployment should use HTTPS, strong secrets, secure
infrastructure configuration, backups, monitoring, and a reviewed
token-revocation strategy.

------------------------------------------------------------------------

## Current Limitations

The current version is a connected full-stack application foundation,
not yet a complete AI legal assistant.

-   No PDF/DOC/DOCX text extraction pipeline is connected to uploads.
-   No chunking or embedding generation is implemented.
-   No vector database is connected.
-   No retrieval step is implemented.
-   The `/ask` endpoint currently returns a placeholder response rather
    than an LLM-generated answer.
-   Document records are created with `Processing` status, but a
    completed indexing workflow is not yet connected.
-   AI-generated legal summaries, clause explanations, risk analysis,
    and citation-backed responses are not implemented.
-   Pricing is demonstrational; payment processing and subscription
    enforcement are not implemented.

VerdictAI should be treated as a software project and
research/assistance tool, not as a substitute for a qualified legal
professional. Any future legal analysis feature should clearly
communicate uncertainty and require human review.

------------------------------------------------------------------------

## Future Scope and Roadmap

The following items are **planned enhancements**. They are not
represented as completed functionality.

### 1. Retrieval-Augmented Generation (RAG)

Integrate a RAG pipeline so the system can answer questions using the
contents of the user's uploaded legal documents.

Proposed processing flow:

``` text
       User uploads a document
                 |
                 v
        File type validation
                 |
                 v
       Text extraction service
       (PDF / DOCX / DOC)
                 |
                 v
          Text cleaning
                 |
                 v
        Document chunking
                 |
                 v
       Embedding generation
                 |
                 v
       Vector database index
                 |
                 v
       User asks a question
                 |
                 v
        Embed the question
                 |
                 v
      Retrieve relevant chunks
                 |
                 v
       Build grounded prompt
                 |
                 v
           LLM response
                 |
                 v
     Answer + source citations
```

A possible implementation would use:

-   **Python** for the AI/RAG service.
-   **FastAPI** to expose ingestion and question-answering endpoints.
-   A document extraction library suitable for PDF and DOCX files.
-   A text splitter for chunking long documents.
-   An embedding model to convert chunks and questions into vectors.
-   A vector store such as ChromaDB or another suitable vector database.
-   An LLM provider/model to generate answers from retrieved context.

The final model, embedding provider, chunking strategy, and vector
database should be selected and evaluated during implementation rather
than treated as already decided.

### 2. Connect the RAG service to the existing backend

The existing Express backend should remain responsible for user
authentication, authorization, document ownership, and application data.

A proposed integration:

1.  A user uploads a document through the existing Express/Multer route.
2.  Express creates the document record and schedules or calls the
    ingestion service.
3.  The Python service extracts text, chunks it, creates embeddings, and
    indexes the chunks.
4.  The service reports ingestion success or failure.
5.  Express updates the document's indexing status in MongoDB.
6.  When a user asks a question, Express verifies the JWT and document
    ownership.
7.  Express sends the question and trusted document/user identifiers to
    the internal RAG service.
8.  The RAG service retrieves only the permitted document context and
    generates an answer.
9.  Express stores the answer and its citations in MongoDB and returns
    them to the frontend.

**Important security requirement:** The RAG service must not trust a
user ID or document ID supplied directly by an unauthenticated client.
Express should perform ownership checks and pass trusted identifiers to
the internal service. The internal service should also be protected
against unauthorized direct access.

### 3. Document-grounded citations

-   Return page numbers and source excerpts for retrieved chunks.
-   Link each answer citation to the relevant part of the uploaded
    document where practical.
-   Store citation metadata with the chat message.
-   Allow users to inspect the source passages behind an answer.
-   Avoid presenting unsupported model statements as facts.

### 4. Legal document analysis

Potential capabilities after RAG is operational:

-   Automatic document summaries.
-   Clause-by-clause explanations in plain language.
-   Identification of important dates, parties, obligations, and
    deadlines.
-   Detection of potentially risky or unusual clauses.
-   Extraction of defined terms and key legal entities.
-   Comparison of two versions of a contract.
-   Question answering over one document or a user-authorized collection
    of documents.

These features will require task-specific prompts, evaluation datasets,
and human review.

### 5. Improved ingestion and processing

-   Background jobs for large documents.
-   Processing status updates such as `Uploaded`, `Extracting`,
    `Indexing`, `Indexed`, and `Failed`.
-   Retry handling and error reporting.
-   Support for scanned PDFs using OCR.
-   Page-aware chunk metadata.
-   Re-indexing when a document is replaced or updated.
-   Cleanup of vector records when a document is deleted.

### 6. Better retrieval and answer quality

-   Hybrid retrieval combining semantic and keyword search.
-   Metadata filtering by user, document, page, and document type.
-   Reranking retrieved passages.
-   Context-window management.
-   Query rewriting for complex legal questions.
-   Evaluation of retrieval precision, answer faithfulness, citation
    accuracy, and latency.

### 7. Further product enhancements

-   Multi-document question answering.
-   Contract comparison and change detection.
-   Exportable summaries and analysis reports.
-   OCR support for scanned documents and images.
-   Real subscription and payment integration.
-   Team workspaces and collaboration.
-   Audit logs and administrative analytics.
-   More granular user roles and access policies.

------------------------------------------------------------------------

## Testing

Backend scripts currently include:

``` bash
# Run offline backend tests
cd verdict-ai-backend/backend
npm test
```

An API integration test is also available:

``` bash
npm run test:api
```

The API integration test requires a correctly configured backend
environment and a reachable MongoDB database.

Frontend production build:

``` bash
cd frontend
npm run build
```

Frontend lint:

``` bash
npm run lint
```

------------------------------------------------------------------------

## Project Status

  Component                          Status
  ---------------------------------- -----------------------------------
  React frontend and navigation      Implemented
  Registration and login             Implemented
  JWT authentication                 Implemented
  Role-based admin authorization     Implemented
  MongoDB integration                Implemented
  Document upload and validation     Implemented
  User-scoped document management    Implemented
  Document preview/download          Implemented for supported formats
  Persistent document chat history   Implemented
  Real AI question answering         Planned
  RAG ingestion and retrieval        Planned
  Vector database                    Planned
  LLM integration                    Planned
  Citation-backed legal analysis     Planned

------------------------------------------------------------------------

## Contributing

For development:

1.  Create a separate branch for each feature or fix.
2.  Keep frontend and backend environment files local.
3.  Do not commit credentials, uploaded documents, or generated secrets.
4.  Add tests for new backend behavior.
5.  Verify user/document ownership whenever adding document-related
    endpoints.
6.  Update this README when implemented functionality or setup
    requirements change.

------------------------------------------------------------------------

**VerdictAI --- From document management to document-grounded legal
intelligence.**
