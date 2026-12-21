import { ApiError } from "./http.js";

const papers = ["lilac", "peach", "mint", "pink", "sky", "butter"];

export function parseId(id: string) {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
    throw new ApiError(400, "Use a valid letter ID.");
  }
  return id;
}

function checkedText(value: unknown, field: string, max: number) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max || value.includes("\0")) {
    throw new ApiError(400, `${field} must contain 1 to ${max} characters.`);
  }
  return value.trim();
}

export function readFields(value: unknown, allowed: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(400, "Send a JSON object.");
  }
  if (Object.keys(value).some((key) => !allowed.includes(key))) {
    throw new ApiError(400, `Only send these fields — ${allowed.join(", ")}.`);
  }
  return value as Record<string, unknown>;
}

export function parseCover(body: Record<string, unknown>) {
  const title = checkedText(body.title, "Title", 80);
  const paper = checkedText(body.paper, "Stamp", 12);
  if (!papers.includes(paper)) throw new ApiError(400, "Select one of the six stamps.");
  return { title, paper };
}

export function parseLetter(value: unknown) {
  const body = readFields(value, ["title", "paper", "message", "unlock_at"]);
  const cover = parseCover(body);
  const message = checkedText(body.message, "Letter", 4000);
  const iso = checkedText(body.unlock_at, "Opening time", 32);
  const unlock = Date.parse(iso);
  if (!Number.isFinite(unlock) || !iso.endsWith("Z") || unlock <= Date.now()) {
    throw new ApiError(400, "Choose a future date and time in UTC.");
  }
  return { ...cover, message, unlock_at: new Date(unlock).toISOString() };
}
