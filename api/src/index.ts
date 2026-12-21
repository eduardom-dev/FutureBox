import express from "express";
import cors from "cors";
import { handleError, logRequest, notFound } from "./http.js";

const app = express();
const origins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((value) => value.trim())
  .filter((value) => value && value !== "*");

app.use(logRequest);
app.use(cors({ origin: origins, methods: ["GET", "POST", "PATCH", "DELETE"] }));
app.use(express.json({ limit: "40kb" }));

app.get("/", (_req, res) => {
  res.json({ name: "FutureBox", health: "/health" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", now: new Date().toISOString() });
});

app.use(notFound);
app.use(handleError);
export default app;
