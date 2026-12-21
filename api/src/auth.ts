import type { RequestHandler } from "express";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.js";
import { ApiError } from "./http.js";

// Express keeps res.locals separate for every request.
declare global {
  namespace Express {
    interface Locals {
      userId: string;
      db: SupabaseClient<Database>;
    }
  }
}

const auth = { persistSession: false, autoRefreshToken: false };
export const checkSession: RequestHandler = async (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  const token = req.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) throw new ApiError(401, "Please sign in to use your mailbox.");

  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
  if (!url || !secret || !key) throw new ApiError(503, "The mailbox server needs configuration.");

  // The server-only client verifies the session. It never reads or writes letters.
  const verifier = createClient(url, secret, { auth });
  const { data, error } = await verifier.auth.getUser(token);
  if (error || !data.user) throw new ApiError(401, "Sign in again to continue.");

  res.locals.userId = data.user.id;
  // Scope all table and function calls to this user so PostgreSQL enforces RLS.
  res.locals.db = createClient<Database>(url, key, {
    auth,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  next();
};
