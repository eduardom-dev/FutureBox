import type { ErrorRequestHandler, RequestHandler } from "express";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const logRequest: RequestHandler = (req, res, next) => {
  const path = req.path;
  const started = Date.now();
  res.on("finish", () => {
    console.log(`${req.method} ${path} ${res.statusCode} ${Date.now() - started}ms`);
  });
  next();
};

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Route not found." });
};

export const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err.type === "entity.parse.failed") {
    res.status(400).json({ error: "Send valid JSON." });
    return;
  }
  if (err.status === 413) {
    res.status(413).json({ error: "Keep the JSON body within 40 KB." });
    return;
  }
  if (err.status === 415) {
    res.status(415).json({ error: "Use UTF-8 JSON." });
    return;
  }
  if (err.status === 400 || err instanceof URIError) {
    res.status(400).json({ error: "Check the URL and request body." });
    return;
  }
  // Log a diagnostic code on the server without forwarding database details.
  console.error("Request failed", err.code ?? "unknown");
  res.status(500).json({ error: "Internal server error." });
};
