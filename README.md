# SQasy AI - Database Design & SQL Assistant

SQasy AI is a simple, beginner-friendly full-stack developer utility powered by the Google Gemini API. It helps you design relational database schemas, generate SQL queries from plain English, and understand existing SQL queries step by step. All successful requests are saved in a local MongoDB database so you can revisit them anytime from the sidebar without calling Gemini again.

---

## Features

1. **Schema Generator**
   - Describe your project requirements in normal English.
   - Generates database tables with columns, data types, and keys (PK, FK, UNIQUE).
   - Lists relationships between tables.
   - Generates complete SQL `CREATE TABLE` statements with a Copy SQL button.

2. **SQL Generator**
   - Write English instructions (you can include your table structure in the same box).
   - Generates a SQL query with a short, beginner-friendly explanation.
   - Includes a Copy SQL button.

3. **SQL Explainer**
   - Paste an existing SQL query.
   - Shows the overall purpose of the query.
   - Breaks down each important clause step by step in simple English.

4. **Shared Local History**
   - Every successful generation is stored in local MongoDB.
   - Click any item in the left sidebar to view its saved input and AI output instantly without calling the Gemini API again.
   - Click **New Session** to clear the workspace and return to the dashboard.

---

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, Lucide React, Native Fetch API
- **Backend:** Node.js, Express.js, Mongoose, Native Fetch API
- **Database:** Local MongoDB (`mongodb://127.0.0.1:27017/schemacraft`)
- **AI:** Google Gemini API (REST `generateContent` endpoint)

---

## Project Structure

```text
QueryNova/
  frontend/
    index.html
    vite.config.js
    package.json
    src/
      App.jsx       # Complete UI, state, API calls, and dynamic output rendering
      main.jsx      # React entry point
      index.css     # Tailwind import, fonts, and scrollbar styling

  backend/
    server.js       # Express server, MongoDB connection, Gemini call, 2 REST APIs
    History.js      # Single Mongoose model for saved requests
    .env.example    # Environment variable template
    package.json

  README.md
  .gitignore
```

---

## Installation & Setup

### Prerequisites

- Node.js (v18 or higher recommended for built-in `fetch`)
- Local MongoDB installed and running on `127.0.0.1:27017`
- A Google Gemini API key from Google AI Studio

### 1. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/` by copying `.env.example`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/schemacraft
GEMINI_API_KEY=your_api_key
GEMINI_MODEL=your_supported_gemini_model
```

Replace `your_api_key` with your real Gemini API key, and replace `your_supported_gemini_model` with a currently supported Gemini model name from your Google AI Studio dashboard.

Start the backend:

```bash
npm start
```

Or with auto-reload during development:

```bash
npm run dev
```

The backend runs on `http://localhost:5000`.

### 2. Setup Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL shown by Vite (usually `http://localhost:5173`).

---

## REST API Endpoints

Only two endpoints are used:

### 1. `POST /api/generate`

Validates the request, calls Gemini with a tool-specific prompt, parses the JSON response, saves the record to MongoDB, and returns the saved document.

**Request Body:**

```json
{
  "tool": "schema",
  "input": "A simple blog app with users, posts, and comments"
}
```

Valid `tool` values: `"schema"`, `"sql"`, `"explain"`.

**Response (`201 Created`):**

```json
{
  "_id": "...",
  "tool": "schema",
  "input": "A simple blog app with users, posts, and comments",
  "response": { ... },
  "createdAt": "2026-12-18T17:30:00.000Z"
}
```

### 2. `GET /api/history`

Returns all previously saved requests sorted newest first (`createdAt: -1`).

---

## MongoDB Model (`backend/History.js`)

Single collection model named `History`:

- `tool`: `String` (`"schema"`, `"sql"`, or `"explain"`)
- `input`: `String` (user's original text)
- `response`: `Object` (structured JSON returned by Gemini)
- `createdAt`: `Date` (defaults to `Date.now`)

---

## How the Project Works (Interview Guide)

Here is a simple 30-second walkthrough you can use in your technical interview:

1. **User clicks a tool** in the React dashboard or top navbar. `App.jsx` switches views using a simple `useState` variable (`activeTool`) instead of React Router.
2. **User enters text and clicks Generate.** The frontend sends a `POST /api/generate` request using the native `fetch()` API with `{ tool, input }`.
3. **Backend validates input and builds a prompt.** Inside `server.js`, a simple `if / else if / else` function (`buildPrompt`) selects instructions for Schema Generator, SQL Generator, or SQL Explainer and asks Gemini to return strict JSON.
4. **Backend calls Gemini securely.** Using Node's built-in `fetch()`, `server.js` sends the prompt to the Gemini REST API with the API key in the `x-goog-api-key` header (loaded from `.env`), so the key is never exposed to the frontend.
5. **Backend parses and saves.** It parses Gemini's JSON text with `JSON.parse()` and stores `{ tool, input, response }` in MongoDB using the `History` Mongoose model. Failed requests are not saved.
6. **Frontend renders dynamically.** `App.jsx` receives the saved document, displays the structured tables/SQL/explanations using `.map()`, and adds the item to the top of the `history` state array.
7. **Zero-cost history recall.** On initial page load, `useEffect` fetches `GET /api/history` once and stores it in React state. Clicking any sidebar item reads that already-fetched object from state, so Gemini is not called again.

### Quick File-by-File Summary

- **`backend/History.js`**: Defines the single Mongoose schema (`tool`, `input`, `response`, `createdAt`).
- **`backend/server.js`**: Sets up Express + CORS, connects to MongoDB, selects prompts, calls Gemini API, parses JSON, saves to MongoDB, and serves `POST /api/generate` and `GET /api/history`.
- **`frontend/src/App.jsx`**: Holds the entire UI using only `useState` and `useEffect`—sidebar, navbar, dashboard cards, tool input form, loading/error states, Copy button, Clear button, and structured output views.
- **`frontend/src/index.css`**: Loads Tailwind CSS and sets the Inter, Space Grotesk, and JetBrains Mono fonts.

---

## Security Note

- The Gemini API key is kept strictly in `backend/.env` and never sent to or stored in the frontend.
- `.env` is listed in `.gitignore` so secrets are never committed to Git.
