# FutureBox

Write a letter to your future self, choose a stamp and seal it until an opening date. The React website uses an Express API adapted from Project 4 and Supabase Auth. This repository has one folder for each Vercel project.

**Reading is private.** Signed-in users can see only their own covers. Even the author must wait for the PostgreSQL clock to reach the opening time to read a message. The database administrator retains access to stored data. Use fictional content for the class demo.

| Deployment | Production URL |
| --- | --- |
| React site | https://futurebox-site.vercel.app |
| Express API | https://futurebox-api.vercel.app |

## Quick demo

For a sample without accounts, run `cd site`, `npm ci` and `npm run demo` from the repository root. Open the local address that Vite prints. Read a ready letter, then use the one-minute option to see a new letter become ready. Sample changes disappear on refresh. Account sign-in and server enforcement are part of the standard build below.

## Run locally

Use Node.js 22.13 or newer. From the root, use two PowerShell terminals. On macOS or Linux replace each PowerShell copy line with `cp -n .env.example .env`. Copy the environment files only if missing. If a local file already exists, compare it with the current example and add any new variables.

1. In a Supabase project, run [futurebox.sql](api/sql/futurebox.sql) once in the SQL Editor. The script creates new tables and leaves the Project 4 question bank unchanged. Enable email and password sign-in. The Data API needs the `public` schema enabled.
2. Under Authentication, add your local site (normally `http://localhost:5173`) to the allowed redirects. If email confirmation is enabled, follow the link in the confirmation message before signing in.
3. Set up the API in the first terminal.

```powershell
cd api
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Fill in `api/.env` using the table below. Run `npm test` and `npm run dev`. Visit the [health route](http://127.0.0.1:3000/health).

4. Set up the site from the repository root in the second terminal.

```powershell
cd site
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Fill in `site/.env`. Run `npm run dev` and open [FutureBox](http://localhost:5173). Keep both terminals running. Run `npm run build` in each folder to verify production compilation.

| Folder | Variable | What to use |
| --- | --- | --- |
| site | `VITE_API_URL` | Express base URL without a trailing slash |
| site | `VITE_SUPABASE_URL` | Supabase project URL |
| site | `VITE_SUPABASE_PUBLISHABLE_KEY` | The project's public, publishable key |
| api | `SUPABASE_URL` | The same Supabase URL |
| api | `SUPABASE_SECRET_KEY` | Server secret used for session verification only |
| api | `SUPABASE_PUBLISHABLE_KEY` | The same publishable key used on the site |
| api | `CORS_ORIGINS` | Comma-separated browser origins, including the exact site origin without a path or trailing slash |
| api | `PORT` | Optional local port, defaults to 3000 |

The local addresses are in the example files. Only the API uses the secret. Keep it out of `VITE_` variables, code, tests, screenshots and Git. Restart the appropriate process when changing a local environment variable.

## Try the private mailbox

- The default site requires sign-in. Try a one-minute letter, refresh, and check the countdown. Wait for the letter to become ready and open it.
- Use the pencil to change a stamp or title. The message and opening date are fixed after sealing. Use the trash button to delete a letter after confirming. Search by title, choose a status, or sort by writing date or upcoming opening time.

## How ownership works

The site restores a session with `getSession()` and listens for changes with `onAuthStateChange()`. Requests carry a bearer token. [checkSession](api/src/auth.ts) verifies it with Supabase and creates a separate database client for the request using the publishable key and that token. Each new row takes its owner from `auth.uid()`.

The cover and message are created in one transaction. Row Level Security on both tables limits access by owner. The message additionally requires a matching cover whose opening time has arrived. [The routes](api/src/letters.ts) return metadata for the mailbox and fetch text only on an open request.

## API reference

The site reads the API address from `VITE_API_URL` and sends `Authorization: Bearer <access_token>` with every private request. The API uses exact origins for browser access. CORS alone cannot identify the caller, so every private route checks the session as well.

| Method and path | Access | Input | Success |
| --- | --- | --- | --- |
| `GET /` | Public | None | 200 with service information |
| `GET /health` | Public | None | 200 with status and server time |
| `GET /letters` | Private | None | 200 with the caller's covers and current server time |
| `POST /letters` | Private | Title, stamp, message, opening time | 201 with the new cover |
| `POST /letters/:id/open` | Private | No body | 200 with the cover and message, also marks it opened |
| `PATCH /letters/:id` | Private | Title and stamp together | 200 with the edited cover |
| `DELETE /letters/:id` | Private | No body | 200 with the removed ID |

For example, send the following JSON to create a letter. Choose a future UTC timestamp.

```json
{
  "title": "After graduation",
  "paper": "mint",
  "message": "What surprised you most about this year?",
  "unlock_at": "2032-06-15T17:00:00.000Z"
}
```

A cover includes `id`, `title`, `paper`, `created_at`, `unlock_at` and `opened`. Title length is 1–80 characters and messages allow 1–4,000. The six paper values are `lilac`, `peach`, `mint`, `pink`, `sky` and `butter`. The website converts local times to UTC before submitting.

Errors are JSON objects with an `error` field. Invalid input returns 400. Missing and unverified sessions return 401. A missing letter or one owned by another account returns 404. A sealed message returns 423. Server configuration and unexpected failures use 503 and 500 respectively.

## Track A walkthrough

1. [App.jsx](site/src/App.jsx) restores the saved session and listens for sign-in, sign-out and token renewal events. A new account gets a fresh mailbox component. [SignIn.jsx](site/src/SignIn.jsx) sends the password to Supabase Auth.
2. [api.js](site/src/api.js) passes the session access token to Express. [index.ts](api/src/index.ts) applies the CORS list, then runs the verifier before parsing a private request.
3. [auth.ts](api/src/auth.ts) calls `getUser(token)`. It stores the verified user ID and a separate request-scoped client in `res.locals`. Only the verifier uses the secret key. The data client has the publishable key and the user's bearer token.
4. [futurebox.sql](api/sql/futurebox.sql) creates policies for each action on both tables. The `seal_letter` function runs with the caller's privileges and inserts the two rows together. If either insert fails, neither row is saved. A composite foreign key connects both rows to the same owner.
5. A cover update can only touch the title, stamp and opened flag. Grants prevent changes to ownership and the opening date. The text table denies direct edits and deletions. Deleting the owner's cover removes its text by cascade.
6. [Mailbox.jsx](site/src/Mailbox.jsx) uses the server time for the countdown. The text policy compares the opening time with the database's own `now()`. [letters.ts](api/src/letters.ts) only marks a letter opened after the text becomes readable.

The type definitions in [database.types.ts](api/src/database.types.ts) were generated by the Supabase CLI from the public schema. After a schema change, regenerate the types for the project before rebuilding the API.

## Verify before submitting

From `api`, run `npm test`. This compiles TypeScript and runs the API tests, including a local authentication fixture. From `site`, run `npm test` for the countdown and status tests. These commands work without hosted credentials.

For a full check, use two separate browser profiles and two accounts you control. Use fictional text. Create one letter per account and refresh both pages. Each mailbox should retain its owner and show only that person's letters. Verify the one-minute transition, edit a cover, reopen after refreshing, and confirm that deleting a letter removes it from the account. Complete the instructor's Week 13 authorization checks on your own deployment before reporting your tier.

## Deploy the site and API separately


```powershell
cd api
npx vercel --prod
cd ../site
npx vercel --prod
cd ..
```

1. Record both short production domains. The first deployment gives you addresses for the next steps.
2. In the API project's Production environment, set the four API variables in the table above. Leave `PORT` local. Include the exact live site origin plus the two development origins in `CORS_ORIGINS`.
3. In the site project's Production environment, set its three `VITE_` variables. Use the API production base address for `VITE_API_URL`. Set the Supabase Auth Site URL to the live site and include that origin in the allowed redirects.
4. Run both deployment commands again from their respective folders. Vite includes the site's public settings at build time. Repeat the relevant deployment whenever code or variables change. A Classroom Git push alone does not publish this CLI deployment.
5. Replace the pending entries at the top with your actual URLs. In a private window check the live API's `/health` route, sign in to the site, create a letter and reload. Use the production domain for each link.

## Brightspace


Reference pages include [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Supabase Auth](https://supabase.com/docs/reference/javascript/auth-getuser) and [Vercel CLI deployment](https://vercel.com/docs/cli/deploy).
