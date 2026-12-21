# FutureBox

A mailbox for letters to your future self. This first version connects a React site to the health endpoint of the Express server from Project 4. Sample letters live in memory and reset on refresh.

## Run locally

Use Node.js 22.13 or newer. In the first terminal run the following from the repository root.

```sh
cd api
npm ci
npm test
npm run dev
```

In another terminal start in the repository root. From PowerShell, run these commands. On macOS or Linux use `cp .env.example .env` for the copy step.

```powershell
cd site
npm ci
Copy-Item .env.example .env
npm run dev
```

Open [the mailbox](http://localhost:5173). The header checks the Express health endpoint at the address from `VITE_API_URL`. The API reads `CORS_ORIGINS` and `PORT`, defaulting to the two local browser origins listed in `api/.env.example` and port 3000.

Try opening a sample, then write one with the one-minute preset. Keep the tab open for the countdown. This is an interface prototype for made-up data. It has no account or private storage yet.
