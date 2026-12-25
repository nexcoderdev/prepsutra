"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";

// Brute-force brake: at most 10 sign-in attempts per IP per 15 minutes (per server instance).
const WINDOW_MS = 15 * 60_000;
const MAX_TRIES = 10;
const tries = new Map<string, { n: number; reset: number }>();

function allow(ip: string): boolean {
  const now = Date.now();
  for (const [k, v] of tries) if (v.reset <= now) tries.delete(k);
  const t = tries.get(ip) ?? { n: 0, reset: now + WINDOW_MS };
  t.n++;
  tries.set(ip, t);
  return t.n <= MAX_TRIES;
}

export async function loginAction(formData: FormData): Promise<{ error?: string }> {
  const h = headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim().slice(0, 64);
  if (!allow(ip)) return { error: "Too many attempts. Try again in 15 minutes." };
  const email = String(formData.get("email") ?? "").slice(0, 200);
  const password = String(formData.get("password") ?? "").slice(0, 200);
  try {
    await signIn("credentials", { email, password, redirectTo: "/" });
    return {};
  } catch (err) {
    if (err instanceof AuthError) return { error: "Invalid email or password." };
    throw err; // NEXT_REDIRECT on success
  }
}
