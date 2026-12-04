import NextAuth from "next-auth";
import { authConfig } from "@/lib/auth.config";

// Edge middleware: only verifies the JWT (no DB, no bcrypt). Unauthenticated page requests redirect to /login.
// API routes are excluded here and check the session (admin APIs) or the Bearer CRON_SECRET (cron) themselves.
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|login).*)"],
};
