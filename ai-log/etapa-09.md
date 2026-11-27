# Stage 9: AI log
## Tools
- Claude Code
## Key requests
### 1. The Express server
- Asked:
  I asked to follow the Stage 9 guide: replace json-server with an Express API in `backend/`, keep the `/workflows` resource from `tw.json` and the FlowForge data, and write everything in English.
- Got:
  `backend/` with `package.json` (`"type": "module"`, `start` and `dev` with `node --watch`, Express 5 and cors), `.gitignore`, `.env.example` with `PORT` and `CORS_ORIGIN`, and `src/server.js`, `src/app.js`, `src/validation.js` and `src/routes/workflows.js`. The five workflows from the old `db.json` moved into the array in the router.
- Changed or rejected:
  The guide's TaskFlow names became FlowForge names: `routes/workflows.js`, `/workflows`, `TRIGGERS`, `validateWorkflow`, `findIndex` and the message "Workflow not found". The guide's PowerShell and Romanian messages were not used.
### 2. Validation and error codes
- Asked:
  I asked for the same rules as the form (required name, at most 100 characters, one of the three triggers) and for `active` to be checked as a boolean.
- Got:
  `validateWorkflow` returns `{ errors, data }`, where `data` holds only `title`, `trigger` and `active`, so `id`, `user_id` or anything else sent by the client is dropped. PATCH uses `{ partial: true }`. A missing trigger defaults to `webhook` and a missing `active` to `false`. Errors are joined into one `{ "error": "..." }` message, and a body that is not valid JSON gets its own 400 message instead of the parser's text.
- Changed or rejected:
  The form used to send `createdAt`; now the server sets it, like the id, and the line was removed from `WorkflowForm`. That is the only change in the frontend besides `api.js`.
### 3. Connecting the frontend and removing json-server
- Asked:
  I asked to switch the React app to the new server and remove json-server, as table 9.3 says.
- Got:
  `request` in `api.js` reads `body.error` from the failed response, with `.catch(() => ({}))` for bodies that are not JSON. `frontend/db.json`, the `api` script and the `json-server` dev dependency were removed, and `npm install` updated `package-lock.json`. The comments in `api.js` and `constants.js` now point to the Express API and to `validation.js`.
### 4. Testing
- Asked:
  I asked to test the API with curl before the browser, and then the Stage 7 flow on the new server.
- Got:
  On a clean copy of `backend/` (`npm ci`, `npm start` on a separate port): `/health` 200; GET list 200, POST 201 with a new id and `createdAt` (extra `id` / `user_id` ignored), GET 200, PATCH 200, DELETE 204, GET again 404; empty object, empty title, too long title, wrong trigger, non boolean `active`, no body and broken JSON all 400 with `{ "error": ... }`; `/workflows/abc` 400, `/nothing` 404. The CORS preflight for PATCH answered 204 with the allowed origin. A temporary script then drove Chrome against a build pointed at that server: list, validation, add, toggle and delete all survived reloads, the detail page showed the server date, `/workflows/999` showed "Workflow not found", and the console had no CORS errors.
- Changed or rejected:
  The script was not added to the repository.
## What I learned / what did not work
`fetch` from `localhost:5173` to `localhost:3001` is a cross origin request; the browser asks the server first (preflight `OPTIONS` for PATCH with a JSON body) and hides the response if `Access-Control-Allow-Origin` does not match the page.
The order in `app.js` matters: middleware, then routes, then the 404, then the error handler, which Express recognises only by its four parameters.
Without `express.json()`, or without the `Content-Type` header, `req.body` is `undefined`; `req.body ?? {}` sends that case to validation instead of crashing.
The form's validation is only a convenience; curl can send anything, so the server has to check again.
