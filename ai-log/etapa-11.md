# Stage 11: AI log
## Tools
- Claude Code
## Key requests
### 1. Accounts, hashed passwords and tokens
- Asked:
  I asked to follow the Stage 11 guide: register, login and logout, passwords saved with bcrypt, JWT tokens, keeping the FlowForge data and English wording.
- Got:
  `bcryptjs` and `jsonwebtoken` in the backend, `routes/auth.js` with `POST /auth/register`, `POST /auth/login` and `GET /auth/me`, `JWT_SECRET` and `JWT_EXPIRES_IN` in `backend/.env.example`, and the check in `server.js` that stops the server when the secret is missing or shorter than 32 characters.
- Changed or rejected:
  The messages are in English ("Wrong email or password", "An account with this email already exists"), but the request fields stay `nume`, `email` and `parola`, because the guide fixes them for every project and the automated check uses them. The database columns stay `name` and `password_hash` from Stage 10, so the response user is `{ id, name, email }`. I also capped the name at 100 characters and the email at 255, the column sizes, so a long value gets 400 instead of a database error.
### 2. Demo users
- Asked:
  I asked to replace the Stage 10 demo user with two users that have real passwords and different workflows.
- Got:
  Ana Demo and Bogdan Demo in `schema.sql`, with the bcrypt hash of `password123` generated with `bcryptjs`.
- Changed or rejected:
  The guide's password is `parola123`; I used `password123` to keep the app in English. Ana got the three sample workflows from the README and Bogdan the other two (Weekly Invoice Reminder and Support Ticket Escalation, which has no category).
### 3. Protecting the routes
- Asked:
  I asked for the middleware and the ownership rule: the user id only from the token.
- Got:
  `middleware/auth.js` with `requireAuth`, `app.use("/workflows", requireAuth, workflowsRouter)` in `app.js`, and `DEMO_USER_ID` replaced by `req.user.id` in all five places in `routes/workflows.js`, with a comment that explains the rule.
- Changed or rejected:
  `/categories` stays public: it is the shared list for the select, not user data.
### 4. Frontend
- Asked:
  I asked for the auth context, the private routes, the login and register pages and the header with the user's name and the logout button.
- Got:
  The token in `api.js` with `getToken` / `setToken`, the automatic `Authorization` header and the 401 handler; `auth/AuthContext.jsx`, `auth/ProtectedRoute.jsx`, `pages/LoginPage.jsx`, `pages/RegisterPage.jsx`, `pages/AuthForm.module.css`; `AuthProvider` in `main.jsx`; public and private routes in `App.jsx`; the name and Log out in `Layout.jsx`.
- Changed or rejected:
  The theme toggle stayed in the header next to the new links. The forms reuse the look of the create form (`create-panel`, the same inputs). The register fields got their own `register-*` attributes, and the session check shows "Checking session..." with the existing `loading` marker. The token key is `flowforge_token`.
### 5. Testing
- Asked:
  I asked to test the API with curl and the interface in the browser, with two users.
- Got:
  On a separate test database: the server refuses to start without `JWT_SECRET` or with a short one; `/workflows` without a token, with `Bearer` only, with an invalid token and with a token signed with another secret answers 401; Ana sees 1-3, Bogdan 4-5; Ana gets 404 on GET, PATCH and DELETE of workflow 4; a POST with `"user_id": 2` saves the workflow for Ana; wrong password and unknown email get the same 401; register answers 201, then 409 for the same email (also in another case), 400 for a short password, a missing name and an invalid email; the `users` table holds only `$2b$10$...` hashes. A temporary script drove Chrome: `/workflows/1` without a token goes to `/login`, a wrong password shows the message, after login the page returns to `/workflows/1`, a reload keeps the session, Log out clears the token, Bogdan does not see Ana's workflows and gets "Workflow not found" on `/workflows/1`, an invalid saved token goes back to login, register shows the 409, a new account starts empty and can create its own workflow. `npm run lint` and `npm run build` pass.
- Changed or rejected:
  The script was not added to the repository. The checklist with permalinks comes in a separate "Stage 11: checklist" commit, after the code is pushed.
## What I learned / what did not work
A JWT is signed, not encrypted: anyone can read the middle part with `base64 -d`, so only the id and the email go in it, never the password or the hash.
bcrypt is compared, never decrypted, and its random salt gives two users with the same password different hashes; the demo users share one hash only because it was generated once and copied.
Security lives on the server: hiding a page in React does not protect the data, `AND user_id = ?` with the id from the token does.
Answering 404 instead of 403 for another user's workflow, and the same message for both login errors, avoids telling an attacker what exists.
`schema.sql` changes need `docker compose down -v`; without it the old demo user, with no real password, stays in the database.
Keeping the token in `localStorage` is simple but readable by any script in the page; real applications prefer httpOnly cookies.
