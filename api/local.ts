import app from "./src/index.js";

// This file starts a local server. Vercel imports src/index.ts directly.
const port = Number(process.env.PORT ?? 3000);
if (!process.env.VERCEL) {
  app.listen(port, "127.0.0.1", () => {
    console.log(`FutureBox is running at http://127.0.0.1:${port}`);
  });
}
