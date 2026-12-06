# Stage 10: AI log
## Tools
- Claude Code
## Key requests
### 1. MariaDB in Docker and the schema
- Asked:
  I asked to follow the Stage 10 guide: move the data from the server's memory into MariaDB, run in Docker Compose, keep the `/workflows` resource and the FlowForge data, and write everything in English.
- Got:
  `docker-compose.yml` (`mariadb:11.4`, the `flowforge` database and user from `.env`, the `db_data` volume, `schema.sql` mounted in `/docker-entrypoint-initdb.d`, a healthcheck), `.env.example` next to it, a root `.gitignore` with `.env`, `node_modules` and `dist`, and `database/schema.sql` with `users`, `categories` and `workflows`, the foreign keys with `ON DELETE CASCADE` / `ON DELETE SET NULL`, `active BOOLEAN` and `trigger ENUM('webhook', 'schedule', 'manual')`.
- Changed or rejected:
  The guide's TaskFlow names became FlowForge names: `tasks` became `workflows`, `categorii` became `categories` (Marketing, Development, Operations, the ones listed in the README data model), `gata` stayed `active` and `prioritate` stayed `trigger`. `trigger` is a reserved word in MariaDB, so it is written between backticks in the schema and in every query. The sample data is the five workflows from Stage 9, with their original dates; Support Ticket Escalation has no category, to show the `LEFT JOIN`. My machine runs OrbStack instead of Docker Desktop; the same `docker compose` commands work.
### 2. Connecting the backend
- Asked:
  I asked for the connection pool, the passwords in `backend/.env` and the `SELECT 1` check before the server starts.
- Got:
  `src/db.js` with a `mysql2/promise` pool and `server.js` with `import "dotenv/config"`, the check and `process.exit(1)` when the database is down. `backend/.env.example` gained the `DB_*` values.
- Changed or rejected:
  With `localhost`, Node tries both `::1` and `127.0.0.1`, and the combined error has an empty message, so the startup log said only "Cannot connect to the database:". It now falls back to `err.code` (`ECONNREFUSED`). I also added `timezone: "Z"` to the pool: the container runs in UTC and, without it, the dates were read as local time and shifted by two hours.
### 3. Routes on the database
- Asked:
  I asked to rewrite `routes/workflows.js` with parameterized queries and a JOIN, add `GET /categories`, check `category_id` in `validation.js` and turn the foreign key error into 400.
- Got:
  `SELECT_WORKFLOW` with `LEFT JOIN categories`, `mapWorkflow` for the 0 / 1 boolean, `getWorkflow` and `loadWorkflow` (400 / 404), every query with `?` and `AND user_id = ?` for the demo user. PATCH builds `SET` from the keys returned by `validateWorkflow`, never from the request. `ER_NO_REFERENCED_ROW_2` is handled inside the error handler in `app.js`.
- Changed or rejected:
  The date is returned as `created_at`, like in the guide, so the detail page now reads `workflow.created_at` instead of the Stage 8 `createdAt`. The list follows the guide's order, active workflows first, then inactive ones, newest first (`ORDER BY w.active DESC, w.created_at DESC, w.id DESC`). The column names in the dynamic `SET` are also put between backticks, because of `trigger`.
### 4. Frontend: categories and editing
- Asked:
  I asked for the reusable form, the category on the card and editing / deleting on the detail page, with the `data-testid` names from the guide.
- Got:
  `fetchCategories` in `api.js`; `WorkflowForm` with `categories`, `initial`, `onSubmit`, `submitLabel`, `resetAfterSave` and `showStatus`, a category select (`form-category_id`) and the Active checkbox (`form-active`) shown only when editing; `Promise.all` on the list and the detail page; the category label on the card; Edit / Cancel / Delete on the detail page (`detail-edit`, `detail-delete`); the new CSS rules in the three `.module.css` files; `tw.json` with `category_id` and `categories`.
- Changed or rejected:
  The Stage 7 attribute `form-trigger` stayed, since the trigger is the ENUM field. The list error message no longer mentions `npm run api`; it now points to `docker compose up -d` and the backend.
### 5. Testing
- Asked:
  I asked to test the API with curl, then the interface, then persistence.
- Got:
  curl: `/categories` 200; POST with `category_id: 99` 400 "Category not found"; POST with `x'); DROP TABLE workflows; --` 201, saved as text, and the table still there; `category_id: "1"` 400; PATCH of title, `active` and category 200, `category_id: null` 200, only unknown keys 400 "Nothing to update", unknown category 400; `/workflows/1%20OR%201=1` 400. A temporary script drove Chrome: the select lists the three categories, a new workflow appears first with its category, the toggle survives a reload, the edit form starts with the current values, Save changes the title / category / status and survives a reload, Cancel sends nothing, an empty title shows the error, Delete returns to the list and the old URL shows "Workflow not found". `npm run lint` and `npm run build` pass. Data stayed after `docker compose down` / `up -d`, and `down -v` brought back the five sample workflows.
- Changed or rejected:
  The script was not added to the repository. The checklist with permalinks comes in a separate "Stage 10: checklist" commit, after the code is pushed.
## What I learned / what did not work
`schema.sql` runs only when the volume is empty; changing it does nothing until `docker compose down -v`.
There are two `.env` files: the root one is read by Docker when it creates the database, `backend/.env` by the server; if the passwords differ the result is "Access denied".
The `?` placeholders send the values separately from the SQL text, so a title containing SQL stays text; only column names cannot be parameters, which is why PATCH takes them from the validated keys.
MariaDB has no real boolean: `BOOLEAN` is `TINYINT(1)`, so `active` comes back as 0 or 1 and has to be converted.
Vite 8 needs Node 20.19 or newer; with Node 20.18 npm skipped the native rolldown binding and `npm run dev` failed, so I used Node 22.
