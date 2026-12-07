# FlowForge
FlowForge is a web application for creating and managing automated workflows.
Users can organize automations based on different triggers such as webhooks,
scheduled events and manual execution.
## Data model
| Field | Type | Notes |
|---|---|---|
| name | text | required, max 100 characters |
| enabled | boolean | active or inactive workflow |
| trigger | fixed values | Webhook, Schedule, Manual |
| category | relation | Marketing, Development, Operations |
| user | relation | owner of the workflow |
## Sample data
The following sample data will be used across all stages:
1. Lead Qualification — active — Webhook
2. Daily Sales Report — active — Schedule
3. Customer Data Sync — inactive — Manual
## How to run
```
cp .env.example .env && docker compose up -d                       # MariaDB in Docker, port 3306
cd backend && cp .env.example .env && npm install && npm run dev   # terminal 1, http://localhost:3001
cd frontend && npm install && npm run dev                          # terminal 2, http://localhost:5173
```
Set the same `DB_PASSWORD` in both `.env` files before the first `docker compose up -d`,
and put your own random `JWT_SECRET` in `backend/.env` (the command is in `backend/.env.example`).
Demo accounts: `ana@flowforge.local` and `bogdan@flowforge.local`, password `password123`.
Then open the address printed by `npm run dev` (http://localhost:5173).
The API address can be changed through `VITE_API_URL` (see `frontend/.env.example`);
the API port and the allowed origin through `PORT` and `CORS_ORIGIN` (see `backend/.env.example`).
Node.js 20.19 or newer (Vite 8) and Docker are required.
The static mockup from Stages 1 and 2 is kept in `mockup/` and can still be opened directly in a browser.
## AI usage
| Tool | Used for |
|---|---|
| ChatGPT | Project idea, data model, HTML structure and CSS guidance for Stage 1 |
| ChatGPT | JavaScript data logic, immutable functions and console tests for Stage 2 |
| Claude Code | Vite project setup, porting the mockup to JSX and troubleshooting npm for Stage 3 |
| Claude Code | Splitting the card and the list into components with props for Stage 4 |
| Claude Code | Moving the list into state, toggle and delete handlers, and the light / dark switch for Stage 5 |
| Claude Code | Serving the data with json-server, loading it with useEffect, and the loading / error states for Stage 6 |
| Claude Code | The controlled create form with validation, saving add / toggle / delete through the API, and the data-testid markers for Stage 7 |
| Claude Code | React Router pages, the shared layout, the detail and 404 pages, and moving the styles to CSS Modules for Stage 8 |
| Claude Code | The Express API with REST routes, server side validation, CORS and error handling, testing it with curl, and removing json-server for Stage 9 |
| Claude Code | MariaDB in Docker Compose, the schema with three tables, the connection pool, parameterized queries with a JOIN, and editing on the detail page for Stage 10 |
| Claude Code | Register and login with bcrypt and JWT, the auth middleware, the ownership rule on every query, and the auth context, private routes and login / register pages for Stage 11 |
Details for each stage are available in the `ai-log/` folder.
## Status
- [x] Stage 1: static mockup
- [x] Stage 2: data logic in JavaScript
- [x] Stage 3: Vite and React project
- [x] Stage 4: components rendered from data
- [x] Stage 5: local state and events
- [x] Stage 6: data from a mock API
- [x] Stage 7: form and validation
- [x] Stage 8: routing and detail page
- [x] Stage 9: own backend with Express
- [x] Stage 10: MariaDB and full CRUD
- [x] Stage 11: authentication with JWT
- [ ] Stage 12: Docker Compose
## Stage 2: data logic in JavaScript
The application data is moved into a JavaScript file, using an array of objects with unique IDs.
The logic is kept separate from the HTML and CSS: it does not touch the DOM, it does not handle events, and it only prints results to the browser console.
The functions use `map`, `filter`, `find`, and `reduce` to list titles, count active workflows, search by title, add validated items, toggle state, and delete items without mutating the original array.
## Stage 3: Vite and React project
The app now lives in `frontend/`, built with Vite. The data from Stage 2
moved into the main component (`frontend/src/App.jsx`); the list is still printed raw as JSON.
The header shows the total number of workflows and how many are active, both computed from the array.
The styles from Stage 1 are reused in `frontend/src/App.css`, with the layout reduced to one column until the form returns in Stage 7.
## Stage 4: components
The list is rendered from the data, through two components in `frontend/src/components/`:
- `WorkflowList` receives the whole array and renders one card per item with `map` and `key={workflow.id}`; an empty array shows the message "No workflows available."
- `WorkflowCard` receives a single workflow through props and displays it; the `active` flag chooses the card classes and the status text, and the trigger labels, icons and descriptions are kept in a lookup table, separate from the values stored in the data.
Adding an object to the array in `App.jsx` produces one more card without any other change.
## Stage 5: local state and events
The list lives in React state. Checking and deleting work from the page,
and the counters in the header follow automatically. A button in the
header switches between light and dark mode. Changes are lost on refresh,
which is what stage 6 and stage 10 fix.
- `App` owns the list (`useState(INITIAL_WORKFLOWS)`) and is the only place that changes it: `handleToggle` builds a new array with `map` and a copy of the changed workflow, `handleDelete` builds a new array with `filter`, both through `setWorkflows((prev) => ...)`.
- `WorkflowList` passes `onToggle` and `onDelete` down unchanged; `WorkflowCard` has a controlled checkbox bound to `active` and a Delete button with an `aria-label` that names the workflow.
- The header counter is derived from the list on every render, not kept in a separate state.
- The theme is kept in state and written as `data-theme` on `<html>`; the CSS only redefines the color variables, so the system theme still applies until the user picks one.
## Stage 6: data from a mock API
The list is served by json-server from `frontend/db.json`. The app fetches it on load
and shows a loading state and an error state.

    npm run api   # terminal 1, http://localhost:3001
    npm run dev   # terminal 2, http://localhost:5173

- `db.json` holds the five workflows under the `workflows` key, so json-server exposes `GET /workflows`. json-server is pinned to `0.17.4`, which keeps numeric ids.
- `src/api.js` is the only file that calls `fetch`; it reads the address from `VITE_API_URL` (fallback `http://localhost:3001`) and throws when `res.ok` is false.
- `App` starts with `useState([])` and loads the list in a `useEffect` with `[]`, with `loading` and `error` states and an `ignore` flag in the cleanup.
- While waiting, the panel shows "Loading workflows..."; when the API is down it shows the error and tells you to run `npm run api`.
- Toggling and deleting still change only the local state, so they are lost on refresh until Stage 7.
## Stage 7: form and validation
Workflows can be created from the page. The form is controlled and validated,
and every change (add, toggle, delete) goes to the API before it shows up
in the list, so all changes survive a refresh.
- `src/api.js` has a shared `request` helper (JSON header, `res.ok` check, empty body on 204) and one function per operation: `fetchWorkflows`, `createWorkflow` (POST), `updateWorkflow` (PATCH) and `deleteWorkflow` (DELETE).
- `WorkflowForm` keeps the name and the trigger in state (`value` + `onChange`). It rejects an empty name, a name over 100 characters and a trigger outside Webhook / Schedule / Manual, and shows the message under the fields instead of using `alert`.
- While saving, the button is disabled and reads "Saving..."; the fields are cleared only after the server confirms, so a failed save keeps the text.
- `App` adds the object returned by the server (with its new id) and replaces a toggled workflow with the server's copy. New workflows start inactive.
- The form is back in the left column, next to the list, as in the Stage 1 mockup; below 700px the panels stack.
- `tw.json` in the repository root and the `data-testid` attributes (`item`, `item-title`, `item-toggle`, `item-delete`, `empty`, `form`, `form-title`, `form-trigger`, `form-submit`, `form-error`, `loading`, `error`) are for the automated check.
## Stage 8: routing and detail page
Three pages behind React Router: the list, a detail page at `/workflows/:id`,
and an about page, plus a 404 page. Component styles moved to CSS Modules.
| Route | Page |
|---|---|
| `/` | `WorkflowsPage`: the create form and the list |
| `/workflows/:id` | `WorkflowDetailPage`: one workflow, loaded with `fetchWorkflow(id)` |
| `/about` | `AboutPage`: what FlowForge is |
| `*` | `NotFoundPage`: any other address |
- `main.jsx` wraps the app in `BrowserRouter`; `App.jsx` only holds the route map.
- `Layout` holds the header, the navigation (`NavLink`, with `end` on `/`), the theme button and the footer, and draws the current page in `<Outlet />`. The workflow counter moved from the header into the list panel.
- The title in each card is a `Link` to the detail page (`data-testid="item-link"`); the checkbox has its own `aria-label` because it is no longer inside a `<label>`.
- The detail page reads the id with `useParams`, reloads when it changes (`[id]`), and shows the trigger with its description, the status, the creation date and the id. A missing id (for example `/workflows/999`) shows an error and a link back.
- New workflows are saved with a `createdAt` date; the five sample workflows in `db.json` received one too.
- Trigger values, labels, icons and descriptions moved to `src/constants.js`, shared by the form, the card and the detail page.
- `App.css` became `index.css` and keeps only the color variables (light, system dark and button dark), base elements, panels, messages, buttons and badges. Every component and page with its own styles has a `.module.css` next to it.
- On the deployed server, refreshing a detail URL needs a fallback to `index.html`; the Vite dev and preview servers already do this.
## Stage 9: own backend
json-server is gone. The API is an Express server in `backend/`, with REST
routes, server side validation and CORS. Data is still kept in memory and
resets on restart.

    cd backend && npm install && npm run dev    # terminal 1, port 3001
    cd frontend && npm install && npm run dev   # terminal 2, port 5173

| Method | Route | Success | Errors |
|---|---|---|---|
| GET | `/workflows` | 200, the list | |
| GET | `/workflows/:id` | 200, one workflow | 400 invalid id, 404 not found |
| POST | `/workflows` | 201, the new workflow | 400 invalid data |
| PATCH | `/workflows/:id` | 200, the updated workflow | 400, 404 |
| DELETE | `/workflows/:id` | 204, no body | 400, 404 |
| GET | `/health` | 200, `{ "status": "ok" }` | |

- `src/server.js` only starts the server; `src/app.js` builds the app: `cors()` with the origin from `CORS_ORIGIN` (default `http://localhost:5173`), `express.json()`, `/health`, the `/workflows` router, a 404 for unknown routes and the central error handler with four parameters.
- `src/routes/workflows.js` keeps the five sample workflows in an array. `findIndex` checks the id with `parseId` and answers 400 / 404 itself, so each route stays short. The server sets `id` and `createdAt`; the form no longer sends a date.
- `src/validation.js` is the field allow list: only `title` (required, trimmed, at most 100 characters), `trigger` (`webhook`, `schedule`, `manual`, the same values as `frontend/src/constants.js`, default `webhook`) and `active` (boolean, default `false`) are kept. With `{ partial: true }` for PATCH, only the fields that were sent are checked; anything else, like `id` or `user_id`, is ignored.
- Every error has the same shape, `{ "error": "..." }`. A body that is not valid JSON gives 400, and an error in the code gives 500 with "Internal server error".
- In the frontend, `request` in `api.js` now throws the server's `error` text, so `/workflows/999` shows "Workflow not found" instead of "Server error: 404".
- `frontend/db.json`, the `api` script and the `json-server` package were removed, and `package-lock.json` was updated with `npm install`.

Testing without the browser (`-w` prints the status code):

    curl -s -w '  => %{http_code}\n' http://localhost:3001/workflows
    curl -s -w '  => %{http_code}\n' -X POST http://localhost:3001/workflows \
      -H "Content-Type: application/json" \
      -d '{"title":"From curl","trigger":"schedule"}'
    curl -s -w '  => %{http_code}\n' -X POST http://localhost:3001/workflows \
      -H "Content-Type: application/json" -d '{"title":""}'
    curl -s -w '  => %{http_code}\n' -X PATCH http://localhost:3001/workflows/6 \
      -H "Content-Type: application/json" -d '{"active":true}'
    curl -s -w '  => %{http_code}\n' http://localhost:3001/workflows/999
    curl -s -w '  => %{http_code}\n' -X DELETE http://localhost:3001/workflows/6

## Stage 10: MariaDB and full CRUD
MariaDB runs in Docker. Data lives in three tables, with foreign keys,
parameterized queries and a JOIN that brings the category name with every
workflow. Editing is done on the detail page.

    cp .env.example .env                 # then change the passwords
    docker compose up -d                 # starts the database, runs database/schema.sql on the first start
    cd backend && cp .env.example .env   # same DB_USER, DB_PASSWORD, DB_NAME, DB_PORT
    npm install && npm run dev           # "Connected to MariaDB", then "API running..."

| Command | What it does |
|---|---|
| `docker compose up -d` | starts the database in the background |
| `docker compose ps` | shows whether it runs and is healthy |
| `docker compose logs -f db` | follows the database log |
| `docker compose down` | stops the container, keeps the data |
| `docker compose down -v` | stops it and deletes the data, so `schema.sql` runs again |

- `docker-compose.yml` uses `mariadb:11.4`, creates the `flowforge` database and the `flowforge` user from `.env` (the app never uses `root`), keeps the data in the `db_data` volume, mounts `database/schema.sql` into `/docker-entrypoint-initdb.d` and has a healthcheck. Only `.env.example` is committed; the root `.gitignore` ignores `.env`, `node_modules` and `dist`.
- `database/schema.sql` starts with `SET NAMES utf8mb4` and creates `users`, `categories` (Marketing, Development, Operations) and `workflows`. `workflows.user_id` uses `ON DELETE CASCADE`, `workflows.category_id` is nullable with `ON DELETE SET NULL`, `active` is a `BOOLEAN` and `trigger` an `ENUM('webhook', 'schedule', 'manual')`, the same values as `validation.js` and `constants.js`. `trigger` is a reserved word in MariaDB, so it is always written between backticks. The five sample workflows and a demo user (id 1, no real password until Stage 11) are inserted; Support Ticket Escalation has no category.
- `backend/src/db.js` creates a `mysql2/promise` pool from `backend/.env` (`timezone: "Z"`, so dates come back in UTC). `server.js` loads `dotenv/config` and runs `SELECT 1` before `listen`; when the database is down it prints the reason and exits.
- `routes/workflows.js` keeps the same routes, now `async`. Every query uses `?` placeholders and `AND user_id = ?` with the fixed `DEMO_USER_ID` (replaced by the token in Stage 11). `SELECT_WORKFLOW` is a `LEFT JOIN` with `categories`, used for the list, the detail and the answer after `INSERT` / `UPDATE`, so the response always holds `category_name`. `mapWorkflow` turns `active` from 0 / 1 into a boolean, and the creation date is returned as `created_at`. PATCH builds `SET` only from the keys accepted by `validateWorkflow`; the values stay parameters. The list is ordered by the server: active workflows first, then inactive ones, newest first.
- `routes/categories.js` serves `GET /categories`. `validation.js` accepts `category_id` (positive integer or `null`); an id that does not exist is caught by the foreign key and `app.js` turns `ER_NO_REFERENCED_ROW_2` into 400 "Category not found".
- In the frontend, `api.js` has `fetchCategories`. `WorkflowForm` takes `categories`, `initial`, `onSubmit`, `submitLabel`, `resetAfterSave` and `showStatus`, so the same form creates and edits; it gained a category select (`form-category_id`) and, when editing, the Active checkbox (`form-active`). The list and the detail page load workflows and categories with `Promise.all`. The card shows the category next to the trigger badge, new workflows go to the top of the list, and the detail page reads the date from `created_at`.
- The detail page shows the category and has Edit (`detail-edit`) and Delete (`detail-delete`, with `confirm`). Edit swaps the details for the form with the current values; Save sends PATCH, Cancel goes back without sending anything, and Delete returns to the list.
- `tw.json` has `"category_id": 1` in the sample and `"categories": "categories"`.

| Method | Route | Success | Errors |
|---|---|---|---|
| GET | `/workflows` | 200, the list with `category_name` | |
| GET | `/workflows/:id` | 200, one workflow | 400 invalid id, 404 not found |
| POST | `/workflows` | 201, the new workflow | 400 invalid data or unknown category |
| PATCH | `/workflows/:id` | 200, the updated workflow | 400, 404 |
| DELETE | `/workflows/:id` | 204, no body | 400, 404 |
| GET | `/categories` | 200, `[{ id, name }]` | |

Checking the two protections and the data in the container (`-p` asks for `DB_PASSWORD` from `.env`):

    curl -s -w '  => %{http_code}\n' -X POST http://localhost:3001/workflows \
      -H "Content-Type: application/json" -d '{"title":"Lab","category_id":99}'
    curl -s -w '  => %{http_code}\n' -X POST http://localhost:3001/workflows \
      -H "Content-Type: application/json" -d "{\"title\":\"x'); DROP TABLE workflows; --\"}"
    docker compose exec db mariadb -u flowforge -p flowforge -t \
      -e 'SELECT w.id, w.title, w.active, c.name AS category FROM workflows w LEFT JOIN categories c ON c.id = w.category_id'

The first answers 400 "Category not found", the second 201 with the title saved as plain text, and the table is still there.
## Stage 11: authentication
Register and login with hashed passwords and JWT. Every workflow belongs to a
user, and the user id always comes from the token, never from the request
body. Demo accounts: ana@flowforge.local and bogdan@flowforge.local,
password password123.

    cd backend && npm install                      # bcryptjs and jsonwebtoken
    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
    # put the result in backend/.env as JWT_SECRET (see backend/.env.example)
    docker compose down -v && docker compose up -d # schema.sql runs again, with the two demo users
    npm run dev

- `backend/.env.example` has `JWT_SECRET` and `JWT_EXPIRES_IN=2h`. The value in the example is public, so it is only a placeholder. `server.js` refuses to start when `JWT_SECRET` is missing or shorter than 32 characters, instead of falling back to a secret that is easy to guess.
- `database/schema.sql` replaces the Stage 10 demo user with Ana Demo and Bogdan Demo, both with the bcrypt hash of `password123` (cost 10). Ana owns the three sample workflows from the README, Bogdan the other two, so the separation can be seen right away.
- `routes/auth.js`: `POST /auth/register` checks the name, the email and a password of at least 8 characters, saves `bcrypt.hash(password, 10)` and answers 201 with `{ token, user }`; an email that is already used is `ER_DUP_ENTRY`, turned into 409. `POST /auth/login` compares with `bcrypt.compare` and answers 401 "Wrong email or password" both for a wrong password and for an unknown email, so nobody can find out which accounts exist. `GET /auth/me` returns the current user. `publicUser` keeps the hash out of every response, and the token holds only `sub` (the user id) and `email`, since anyone can read its content. Emails are saved in lower case. The request fields are `nume`, `email` and `parola`, the names fixed by the course guide for every project.
- `middleware/auth.js`: `requireAuth` reads `Authorization: Bearer <token>`, checks the signature with `jwt.verify` and sets `req.user`; a missing, malformed, forged or expired token gets 401. In `app.js` it sits in front of the whole `/workflows` router; `/auth`, `/categories` and `/health` stay public.
- `routes/workflows.js`: `DEMO_USER_ID` is gone and every query uses `req.user.id`, in the list, `loadWorkflow`, `INSERT`, `UPDATE` and `DELETE`. Nothing reads `user_id` from the body or the query string; `validateWorkflow` drops it with every other unknown field. Another user's workflow answers 404, the same as an id that does not exist, not 403, so its existence is not confirmed.
- Frontend: `api.js` keeps the token in `localStorage` (`flowforge_token`), adds the header in `request()` and, on a 401 from a protected route, calls the logout handler registered by `AuthProvider`. `auth/AuthContext.jsx` holds `user`, `checking`, `login`, `register` and `logout`; on start, a saved token is checked with `/auth/me`, so a refresh keeps the session and an expired token simply logs the user out. `auth/ProtectedRoute.jsx` wraps `/` and `/workflows/:id` and sends visitors to `/login`, remembering the page they asked for in `state.from`; after logging in they land there. `/about`, `/login` and `/register` stay public.
- `LoginPage` (`login-email`, `login-password`, `login-submit`, `login-error`) and `RegisterPage` (name, email, password and confirmation, `register-*`) are controlled forms that show the server's messages, for example the 409. The header shows the user's name (`user-name`) and Log out (`logout`) for a logged in user, and Log in / Sign up for a visitor; Workflows is shown only after login.

| Method | Route | Success | Errors |
|---|---|---|---|
| POST | `/auth/register` | 201, `{ token, user }` | 400 invalid data, 409 email already used |
| POST | `/auth/login` | 200, `{ token, user }` | 401 wrong email or password |
| GET | `/auth/me` | 200, `{ id, name, email }` | 401 |
| any | `/workflows...` | as in Stage 10, only the user's own workflows | 401 without a valid token, 404 for another user's workflow |

Checking the ownership rule with curl:

    TOKEN=$(curl -s -X POST localhost:3001/auth/login -H "Content-Type: application/json" \
      -d '{"email":"ana@flowforge.local","parola":"password123"}' \
      | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
    curl -s -w '  => %{http_code}\n' localhost:3001/workflows                                  # 401
    curl -s -w '  => %{http_code}\n' -H "Authorization: Bearer $TOKEN" localhost:3001/workflows    # Ana's three workflows
    curl -s -w '  => %{http_code}\n' -H "Authorization: Bearer $TOKEN" localhost:3001/workflows/4  # Bogdan's: 404
    curl -s -w '  => %{http_code}\n' -X DELETE -H "Authorization: Bearer $TOKEN" localhost:3001/workflows/4  # 404
    echo $TOKEN | cut -d. -f2 | base64 -d 2>/dev/null; echo                                      # sub, email, iat, exp
    docker compose exec db mariadb -u flowforge -p flowforge -t -e "SELECT id, email, password_hash FROM users"

The passwords appear only as hashes that start with `$2b$10$`.
## Stage 1 checklist
| ID | Requirement | Where | How to check |
|---|---|---|---|
| S1-R1 | README with description, fields, sample data and run instructions | README.md | Read README |
| S1-R2 | AI usage section | README.md | Read AI usage |
| S1-R3 | AI log for Stage 1 | ai-log/etapa-01.md | Open file |
| S1-R4 | Header, form and three workflow cards | index.html | Open page |
| S1-R5 | One visually finished workflow | css/style.css | Check Customer Data Sync |
| S1-R6 | Two columns desktop, one below 700px | css/style.css | Resize browser |
| S1-R7 | Visible focus and dark theme | css/style.css | Use Tab and dark mode |
| S1-R8 | Stage 1 commit published | GitHub | Check commit history |
## Stage 2 checklist
| ID | Requirement | Where | How to check |
|---|---|---|---|
| S2-R1 | JavaScript file linked and logs on page load | index.html | Open page and check Console |
| S2-R2 | Array contains at least three items with id, title, state and fixed trigger | workflows.js | Read file |
| S2-R3 | List, count, search, add, toggle and delete functions work | workflows.js | Check console output |
| S2-R4 | Add rejects empty name and invalid trigger | workflows.js | Read validation logs |
| S2-R5 | Original array remains unchanged after add | workflows.js | Check console output |
| S2-R6 | README Stage 2 section and AI log exist | README.md, ai-log/etapa-02.md | Read files |
| S2-R7 | Stage 2 commit published | GitHub | Check commit history |
## Stage 3 checklist
| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S3-R1 | npm run dev starts without errors | [frontend/package.json](https://github.com/stefan-ilinca/ProiectTW/blob/9b055ca998bcdf4a568b104d015ec1fcac73ee45/frontend/package.json#L6-L11) | npm install, npm run dev |
| S3-R2 | App name and counter computed from data | [frontend/src/App.jsx#L8-L23](https://github.com/stefan-ilinca/ProiectTW/blob/9b055ca998bcdf4a568b104d015ec1fcac73ee45/frontend/src/App.jsx#L8-L23) | Edit data, save, watch the header |
| S3-R3 | Data from README, not from the example | [frontend/src/App.jsx#L1-L5](https://github.com/stefan-ilinca/ProiectTW/blob/9b055ca998bcdf4a568b104d015ec1fcac73ee45/frontend/src/App.jsx#L1-L5) | Compare with the sample data in README |
| S3-R4 | Stage 1 styles reused | [frontend/src/App.css](https://github.com/stefan-ilinca/ProiectTW/blob/9b055ca998bcdf4a568b104d015ec1fcac73ee45/frontend/src/App.css#L95-L105) | Look at the page |
| S3-R5 | node_modules ignored, build passes | [frontend/.gitignore](https://github.com/stefan-ilinca/ProiectTW/blob/9b055ca998bcdf4a568b104d015ec1fcac73ee45/frontend/.gitignore#L10-L11) | npm run build |
| S3-R6 | README Stage 3 section and AI log | [README.md](https://github.com/stefan-ilinca/ProiectTW/blob/9b055ca998bcdf4a568b104d015ec1fcac73ee45/README.md), [ai-log/etapa-03.md](https://github.com/stefan-ilinca/ProiectTW/blob/9b055ca998bcdf4a568b104d015ec1fcac73ee45/ai-log/etapa-03.md) | Read files |
| S3-R7 | Commit "Stage 3" pushed | [commit 9b055ca](https://github.com/stefan-ilinca/ProiectTW/commit/9b055ca998bcdf4a568b104d015ec1fcac73ee45) | Check commit history |
## Stage 4 checklist
| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S4-R1 | 2+ components in src/components/ | [frontend/src/components/](https://github.com/stefan-ilinca/ProiectTW/tree/59ca1085db6f8a0b3ab5867a4688400aa165c85f/frontend/src/components) | Open folder |
| S4-R2 | Card receives data through props | [WorkflowCard.jsx#L21-L36](https://github.com/stefan-ilinca/ProiectTW/blob/59ca1085db6f8a0b3ab5867a4688400aa165c85f/frontend/src/components/WorkflowCard.jsx#L21-L36) | Read |
| S4-R3 | map + key={id}, no console warnings | [WorkflowList.jsx#L9-L15](https://github.com/stefan-ilinca/ProiectTW/blob/59ca1085db6f8a0b3ab5867a4688400aa165c85f/frontend/src/components/WorkflowList.jsx#L9-L15) | F12, Console |
| S4-R4 | Message for empty list | [WorkflowList.jsx#L5-L7](https://github.com/stefan-ilinca/ProiectTW/blob/59ca1085db6f8a0b3ab5867a4688400aa165c85f/frontend/src/components/WorkflowList.jsx#L5-L7) | Set array to [] in App.jsx |
| S4-R5 | State changes the card look | [WorkflowCard.jsx#L25](https://github.com/stefan-ilinca/ProiectTW/blob/59ca1085db6f8a0b3ab5867a4688400aa165c85f/frontend/src/components/WorkflowCard.jsx#L25), [#L40-L47](https://github.com/stefan-ilinca/ProiectTW/blob/59ca1085db6f8a0b3ab5867a4688400aa165c85f/frontend/src/components/WorkflowCard.jsx#L40-L47) | Toggle an active flag |
| S4-R6 | README Stage 4 section and AI log | [README.md](https://github.com/stefan-ilinca/ProiectTW/blob/59ca1085db6f8a0b3ab5867a4688400aa165c85f/README.md), [ai-log/etapa-04.md](https://github.com/stefan-ilinca/ProiectTW/blob/59ca1085db6f8a0b3ab5867a4688400aa165c85f/ai-log/etapa-04.md) | Read files |
| S4-R7 | Commit "Stage 4" pushed | [commit 59ca108](https://github.com/stefan-ilinca/ProiectTW/commit/59ca1085db6f8a0b3ab5867a4688400aa165c85f) | Check commit history |
## Stage 5 checklist
| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S5-R1 | List kept in useState, in App | [App.jsx#L19](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/frontend/src/App.jsx#L19) | Read |
| S5-R2 | Toggling changes state and card look | [App.jsx#L23-L27](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/frontend/src/App.jsx#L23-L27), [WorkflowCard.jsx#L27-L33](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/frontend/src/components/WorkflowCard.jsx#L27-L33) | Click a checkbox |
| S5-R3 | Delete removes the item | [App.jsx#L29-L31](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/frontend/src/App.jsx#L29-L31), [WorkflowCard.jsx#L60-L66](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/frontend/src/components/WorkflowCard.jsx#L60-L66) | Click Delete |
| S5-R4 | Header counter derived, not in state | [App.jsx#L41](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/frontend/src/App.jsx#L41) | Toggle, watch the header |
| S5-R5 | Immutable updates (no push, splice, assignment) | [App.jsx#L23-L31](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/frontend/src/App.jsx#L23-L31) | Read |
| S5-R6 | Light / dark toggle: state + data-theme on html | [App.jsx#L34-L38](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/frontend/src/App.jsx#L34-L38), [App.css#L394-L432](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/frontend/src/App.css#L394-L432) | Click the button, both system themes |
| S5-R7 | No console warnings; README + AI log | [README.md](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/README.md), [ai-log/etapa-05.md](https://github.com/stefan-ilinca/ProiectTW/blob/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91/ai-log/etapa-05.md) | F12, Console |
| S5-R8 | Commit "Stage 5" pushed | [commit fb05a5b](https://github.com/stefan-ilinca/ProiectTW/commit/fb05a5b63d830c5ff36ecddd0bcd965750a8fd91) | Check commit history |
## Stage 6 checklist
| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S6-R1 | npm run api starts, route shows JSON | [package.json#L11](https://github.com/stefan-ilinca/ProiectTW/blob/ca46531a8f6e1e49542d640f2883fe271aa00870/frontend/package.json#L11), [db.json](https://github.com/stefan-ilinca/ProiectTW/blob/ca46531a8f6e1e49542d640f2883fe271aa00870/frontend/db.json) | Open localhost:3001/workflows |
| S6-R2 | Data no longer in React code | [App.jsx#L14](https://github.com/stefan-ilinca/ProiectTW/blob/ca46531a8f6e1e49542d640f2883fe271aa00870/frontend/src/App.jsx#L14) (`useState([])`) | Read |
| S6-R3 | Loading message while waiting | [App.jsx#L94](https://github.com/stefan-ilinca/ProiectTW/blob/ca46531a8f6e1e49542d640f2883fe271aa00870/frontend/src/App.jsx#L94) | `npx json-server --watch db.json --port 3001 --delay 4000` |
| S6-R4 | Error message when API is down | [App.jsx#L95-L100](https://github.com/stefan-ilinca/ProiectTW/blob/ca46531a8f6e1e49542d640f2883fe271aa00870/frontend/src/App.jsx#L95-L100) | Stop npm run api, refresh |
| S6-R5 | fetch only in api.js, URL from env | [api.js#L3-L12](https://github.com/stefan-ilinca/ProiectTW/blob/ca46531a8f6e1e49542d640f2883fe271aa00870/frontend/src/api.js#L3-L12), [.env.example](https://github.com/stefan-ilinca/ProiectTW/blob/ca46531a8f6e1e49542d640f2883fe271aa00870/frontend/.env.example) | Search for fetch |
| S6-R6 | README Stage 6 section + AI log | [README.md](https://github.com/stefan-ilinca/ProiectTW/blob/ca46531a8f6e1e49542d640f2883fe271aa00870/README.md), [ai-log/etapa-06.md](https://github.com/stefan-ilinca/ProiectTW/blob/ca46531a8f6e1e49542d640f2883fe271aa00870/ai-log/etapa-06.md) | Read |
| S6-R7 | Commit "Stage 6" pushed | [commit ca46531](https://github.com/stefan-ilinca/ProiectTW/commit/ca46531a8f6e1e49542d640f2883fe271aa00870) | Check commit history |
## Stage 7 checklist
| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S7-R1 | Controlled form: value + onChange on every field | [WorkflowForm.jsx#L65-L77](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/frontend/src/components/WorkflowForm.jsx#L65-L77) | Read |
| S7-R2 | Empty name shows an error, nothing is sent | [WorkflowForm.jsx#L20-L30](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/frontend/src/components/WorkflowForm.jsx#L20-L30) (`validate`) | Submit empty, watch Network |
| S7-R3 | Added item shows in the list and survives refresh | [App.jsx#L48-L51](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/frontend/src/App.jsx#L48-L51) (`handleAdd`), [api.js#L23-L28](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/frontend/src/api.js#L23-L28) | Add, refresh |
| S7-R4 | Toggle and delete survive refresh | [App.jsx#L53-L71](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/frontend/src/App.jsx#L53-L71) | Toggle / delete, refresh |
| S7-R5 | Button disabled while sending, form cleared only on success | [WorkflowForm.jsx#L32-L52](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/frontend/src/components/WorkflowForm.jsx#L32-L52), [#L92](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/frontend/src/components/WorkflowForm.jsx#L92) | `--delay 3000`; stop the API and submit |
| S7-R6 | tw.json and the data-testid attributes from table 7.3 | [tw.json](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/tw.json), [WorkflowCard.jsx#L27-L69](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/frontend/src/components/WorkflowCard.jsx#L27-L69) | querySelectorAll in the console |
| S7-R7 | README Stage 7 section + AI log | [README.md](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/README.md), [ai-log/etapa-07.md](https://github.com/stefan-ilinca/ProiectTW/blob/c0a1b04d249230ecc3ad694c137c447a15fb7875/ai-log/etapa-07.md) | Read |
| S7-R8 | Commit "Stage 7" pushed | [commit c0a1b04](https://github.com/stefan-ilinca/ProiectTW/commit/c0a1b04d249230ecc3ad694c137c447a15fb7875) | Check commit history |
## Stage 8 checklist
| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S8-R1 | Header navigation changes page without reload | [App.jsx#L11-L18](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/App.jsx#L11-L18), [Layout.jsx#L39-L58](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/components/Layout.jsx#L39-L58) | Click the links, watch Network |
| S8-R2 | Click on an item opens its detail page | [WorkflowCard.jsx#L30-L36](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/components/WorkflowCard.jsx#L30-L36), [WorkflowDetailPage.jsx](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/pages/WorkflowDetailPage.jsx) | Click a title |
| S8-R3 | Refresh on the detail URL works; missing id shows an error | [WorkflowDetailPage.jsx#L18-L65](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/pages/WorkflowDetailPage.jsx#L18-L65) | Refresh /workflows/1, open /workflows/999 |
| S8-R4 | Unknown URL shows the app 404 page | [App.jsx#L16](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/App.jsx#L16) (`path="*"`), [NotFoundPage.jsx](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/pages/NotFoundPage.jsx) | Open /ceva |
| S8-R5 | Each component has its .module.css; index.css only shared styles | [src/components](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/components), [src/pages](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/pages), [index.css](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/index.css) | Read |
| S8-R6 | data-testid attributes from tables 7.3 and 8.2; detail route /workflows/:id | [Layout.jsx#L39](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/components/Layout.jsx#L39), [WorkflowCard.jsx](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/components/WorkflowCard.jsx), [WorkflowDetailPage.jsx#L48-L78](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/pages/WorkflowDetailPage.jsx#L48-L78), [NotFoundPage.jsx](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/pages/NotFoundPage.jsx), [App.jsx#L14](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/frontend/src/App.jsx#L14) | querySelector in the console |
| S8-R7 | README Stage 8 section + AI log | [README.md](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/README.md), [ai-log/etapa-08.md](https://github.com/stefan-ilinca/ProiectTW/blob/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1/ai-log/etapa-08.md) | Read |
| S8-R8 | Commit "Stage 8" pushed | [commit dcff476](https://github.com/stefan-ilinca/ProiectTW/commit/dcff476a0cb31de387b3c76a6ad55eb24bfa9dd1) | Check commit history |
## Stage 9 checklist
| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S9-R1 | npm run dev in backend/ starts the API on 3001 | [backend/package.json#L7-L10](https://github.com/stefan-ilinca/ProiectTW/blob/71f5bcc1276cd09913e431369021710ed1a0e4a0/backend/package.json#L7-L10), [server.js](https://github.com/stefan-ilinca/ProiectTW/blob/71f5bcc1276cd09913e431369021710ed1a0e4a0/backend/src/server.js) | Run it, open /health |
| S9-R2 | All five routes answer with the right codes | [routes/workflows.js#L16-L73](https://github.com/stefan-ilinca/ProiectTW/blob/71f5bcc1276cd09913e431369021710ed1a0e4a0/backend/src/routes/workflows.js#L16-L73) | curl commands from README |
| S9-R3 | Invalid data returns 400 with a clear message | [validation.js#L10-L44](https://github.com/stefan-ilinca/ProiectTW/blob/71f5bcc1276cd09913e431369021710ed1a0e4a0/backend/src/validation.js#L10-L44) | POST with empty title |
| S9-R4 | React app works with json-server removed | [frontend/package.json#L6-L11](https://github.com/stefan-ilinca/ProiectTW/blob/71f5bcc1276cd09913e431369021710ed1a0e4a0/frontend/package.json#L6-L11), [api.js#L12-L16](https://github.com/stefan-ilinca/ProiectTW/blob/71f5bcc1276cd09913e431369021710ed1a0e4a0/frontend/src/api.js#L12-L16) | Stop everything but backend |
| S9-R5 | No CORS errors in the browser console | [app.js#L9](https://github.com/stefan-ilinca/ProiectTW/blob/71f5bcc1276cd09913e431369021710ed1a0e4a0/backend/src/app.js#L9) (cors) | Open console |
| S9-R6 | README Stage 9 section + AI log | [README.md](https://github.com/stefan-ilinca/ProiectTW/blob/71f5bcc1276cd09913e431369021710ed1a0e4a0/README.md), [ai-log/etapa-09.md](https://github.com/stefan-ilinca/ProiectTW/blob/71f5bcc1276cd09913e431369021710ed1a0e4a0/ai-log/etapa-09.md) | Read |
| S9-R7 | Commit "Stage 9" pushed | [commit 71f5bcc](https://github.com/stefan-ilinca/ProiectTW/commit/71f5bcc1276cd09913e431369021710ed1a0e4a0) | Check commit history |
## Stage 10 checklist
| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S10-R1 | Three tables with primary and foreign keys | [database/schema.sql#L17-L45](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/database/schema.sql#L17-L45) | Read, `SHOW TABLES` in the container |
| S10-R2 | Data survives server and container restart | [docker-compose.yml#L17-L21](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/docker-compose.yml#L17-L21) (volume) | Add, restart the server, `docker compose down` / `up -d`, refresh |
| S10-R3 | List shows the category name via JOIN | [routes/workflows.js#L12-L17](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/backend/src/routes/workflows.js#L12-L17) (SELECT_WORKFLOW), [WorkflowCard.jsx#L44-L46](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/frontend/src/components/WorkflowCard.jsx#L44-L46) | Open the list |
| S10-R4 | Add, edit, toggle, delete from the UI | [WorkflowDetailPage.jsx#L59-L73](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/frontend/src/pages/WorkflowDetailPage.jsx#L59-L73), [WorkflowDetailPage.jsx#L155-L170](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/frontend/src/pages/WorkflowDetailPage.jsx#L155-L170), [WorkflowsPage.jsx#L51-L74](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/frontend/src/pages/WorkflowsPage.jsx#L51-L74) | Try each |
| S10-R5 | No SQL built from client values | [routes/workflows.js#L48-L111](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/backend/src/routes/workflows.js#L48-L111) (all queries use ?) | Search for `${` in queries; POST a title with `DROP TABLE` |
| S10-R6 | .env not on GitHub, app user is not root | [.gitignore](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/.gitignore), [backend/.env.example](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/backend/.env.example) | Repo file list |
| S10-R7 | compose up starts the DB, down -v resets it | [docker-compose.yml](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/docker-compose.yml) | Run both |
| S10-R8 | README Stage 10 section + AI log | [README.md#L155-L200](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/README.md#L155-L200), [ai-log/etapa-10.md](https://github.com/stefan-ilinca/ProiectTW/blob/8d423cc8d1be752bb09de1be3211e6a172110d1b/ai-log/etapa-10.md) | Read |
| S10-R9 | Commit "Stage 10" pushed | [commit 8d423cc](https://github.com/stefan-ilinca/ProiectTW/commit/8d423cc8d1be752bb09de1be3211e6a172110d1b) | Check commit history |
## Stage 11 checklist
| ID | Requirement | Where (permalink) | How to check |
|---|---|---|---|
| S11-R1 | register creates an account; password stored only as a bcrypt hash | [routes/auth.js#L30-L63](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/backend/src/routes/auth.js#L30-L63) | `SELECT password_hash FROM users` |
| S11-R2 | wrong login returns 401 with a message that does not say what was wrong | [routes/auth.js#L66-L82](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/backend/src/routes/auth.js#L66-L82) | wrong password, unknown email |
| S11-R3 | protected route returns 401 without token | [app.js#L23](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/backend/src/app.js#L23), [middleware/auth.js](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/backend/src/middleware/auth.js) | curl without header |
| S11-R4 | two users see different lists | [routes/workflows.js#L48-L54](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/backend/src/routes/workflows.js#L48-L54) (req.user.id) | log in as Ana, then Bogdan |
| S11-R5 | another user's item gives 404 on read, update and delete | [routes/workflows.js#L33-L45](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/backend/src/routes/workflows.js#L33-L45) (loadWorkflow) | curl with Ana's token on Bogdan's id |
| S11-R6 | user_id comes only from req.user.id | [routes/workflows.js](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/backend/src/routes/workflows.js) | search for `DEMO_USER_ID`, `req.body.user_id` |
| S11-R7 | refresh keeps the session, logout closes it | [AuthContext.jsx#L12-L26](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/frontend/src/auth/AuthContext.jsx#L12-L26) | refresh, then Log out |
| S11-R8 | README Stage 11 section + AI log | [README.md#L205-L244](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/README.md#L205-L244), [ai-log/etapa-11.md](https://github.com/stefan-ilinca/ProiectTW/blob/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5/ai-log/etapa-11.md) | read |
| S11-R9 | commit "Stage 11" pushed | [commit 5ca0ed0](https://github.com/stefan-ilinca/ProiectTW/commit/5ca0ed07210992fd8aef60f2c2d181ebd49c5cc5) | commit history |
