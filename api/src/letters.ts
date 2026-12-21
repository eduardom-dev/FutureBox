import { Router } from "express";
import { ApiError } from "./http.js";
import { parseId, parseLetter, parseCover, readFields } from "./validation.js";

const letters = Router();
const columns = "id, title, paper, created_at, unlock_at, opened";

letters.get("/", async (_req, res) => {
  const { db, userId } = res.locals;
  const { data, error } = await db
    .from("letters")
    .select(columns)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  res.json({ letters: data, now: new Date().toISOString() });
});

letters.post("/", async (req, res) => {
  const input = parseLetter(req.body);
  // This database function inserts the cover and message together under the caller's identity.
  const { data, error } = await res.locals.db
    .rpc("seal_letter", {
      p_title: input.title,
      p_message: input.message,
      p_paper: input.paper,
      p_unlock_at: input.unlock_at,
    })
    .select(columns)
    .single();
  if (error?.code === "23514") throw new ApiError(400, "Check your letter and choose a future time.");
  if (error) throw error;
  res.status(201).json(data);
});

letters.post("/:id/open", async (req, res) => {
  const id = parseId(req.params.id);
  const { db, userId } = res.locals;
  const cover = await db.from("letters").select("id").eq("id", id).eq("user_id", userId).maybeSingle();
  if (cover.error) throw cover.error;
  if (!cover.data) throw new ApiError(404, "Letter not found.");

  // RLS withholds this row until the database clock reaches unlock_at.
  const text = await db
    .from("letter_texts")
    .select("message")
    .eq("letter_id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (text.error) throw text.error;
  if (!text.data) throw new ApiError(423, "This letter is still sealed.");

  const result = await db
    .from("letters")
    .update({ opened: true })
    .eq("id", id)
    .eq("user_id", userId)
    .select(columns)
    .maybeSingle();
  if (result.error) throw result.error;
  if (!result.data) throw new ApiError(404, "Letter not found.");
  res.json({ ...result.data, message: text.data.message });
});

// The title and stamp are the only editable fields.
letters.patch("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const { db, userId } = res.locals;
  const cover = parseCover(readFields(req.body, ["title", "paper"]));
  const { data, error } = await db
    .from("letters")
    .update(cover)
    .eq("id", id)
    .eq("user_id", userId)
    .select(columns)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError(404, "Letter not found.");
  res.json(data);
});

letters.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const { db, userId } = res.locals;
  // ON DELETE CASCADE removes the matching text without fetching it.
  const { data, error } = await db
    .from("letters")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError(404, "Letter not found.");
  res.json(data);
});

export default letters;
