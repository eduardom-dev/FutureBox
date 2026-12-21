import express from "express";
import cors from "cors";
import { handleError, logRequest, notFound } from "./http.js";

import { checkSession } from "./auth.js";
import letters from "./letters.js";

const app = express();
const origins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((value) => value.trim())
  .filter((value) => value && value !== "*");

app.use(logRequest);
app.use(cors({ origin: origins, methods: ["GET", "POST", "PATCH", "DELETE"] }));

app.get("/", (_req, res) => {
  res.json({ name: "FutureBox", health: "/health", letters: "/letters" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", now: new Date().toISOString() });
});

app.use("/letters", checkSession, express.json({ limit: "40kb" }), letters);
app.use(notFound);
app.use(handleError);
export default app;
