import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe config (no bcrypt, no Prisma) — used by middleware.ts.
 * lib/auth.ts extends it with the Credentials provider for the Node runtime.
 */
export const authConfig = {
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      if (pathname === "/login") return true;
      return auth?.user?.role === "ADMIN";
    },
    jwt({ token, user }) {
      if (user) {
        token.role = user.role ?? "ADMIN";
        if (user.id) token.sub = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.role = typeof token.role === "string" ? token.role : undefined;
        if (token.sub) session.user.id = token.sub;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
