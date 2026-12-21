# FutureBox

Write a letter to your future self, choose a stamp and seal it until an opening date. The React website uses an Express API adapted from Project 4 and Supabase Auth. This repository has one folder for each Vercel project.

**Reading is private.** Signed-in users can see only their own covers. Even the author must wait for the PostgreSQL clock to reach the opening time to read a message. The database administrator retains access to stored data. Use fictional content for the class demo.

| Deployment | Production URL |
| --- | --- |
| React site | Pending deployment |
| Express API | Pending deployment |

## Run locally

Use Node.js 22.13 or newer. From the root, use two PowerShell terminals. On macOS or Linux use `cp` in place of `Copy-Item`. Copy the environment files once, keeping your local versions when updating the code.

1. In a Supabase project, run [futurebox.sql](api/sql/futurebox.sql) once in the SQL Editor. The script creates new tables and leaves the Project 4 question bank unchanged. Enable email and password sign-in.
2. Under Authentication, add your local site (normally `http://localhost:5173`) to the allowed redirects. If email confirmation is enabled, follow the link in the confirmation message before signing in.
3. Set up the API in the first terminal.

```powershell
cd api
npm ci
Copy-Item .env.example .env
```

Fill in `api/.env` using the table below. Run `npm test` and `npm run dev`. Visit the [health route](http://127.0.0.1:3000/health).

4. Set up the site from the repository root in the second terminal.

```powershell
cd site
npm ci
Copy-Item .env.example .env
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

## Try the two versions

- The default site requires sign-in. Try a one-minute letter, refresh, and check the countdown. Wait for the letter to become ready and open it.
- From `site`, `npm run demo` starts a separate sample mailbox without accounts or network requests to Supabase. Its fictional data resets on refresh. Use the standard build for submission.

## How ownership works

The site restores a session with `getSession()` and listens for changes with `onAuthStateChange()`. Requests carry a bearer token. [checkSession](api/src/auth.ts) verifies it with Supabase and creates a separate database client for the request using the publishable key and that token. Each new row takes its owner from `auth.uid()`.

The cover and message are created in one transaction. Row Level Security on both tables limits access by owner. The message additionally requires a matching cover whose opening time has arrived. [The routes](api/src/letters.ts) return metadata for the mailbox and fetch text only on an open request.
