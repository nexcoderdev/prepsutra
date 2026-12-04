import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

/**
 * One PrismaClient per process (global singleton survives Next.js hot reload).
 *
 * - Neon host (*.neon.tech) -> @prisma/adapter-neon over Neon's serverless driver (WebSocket, no TCP/pg cold start).
 * - Any other Postgres (local docker, CI, the fake URL used during `next build`) -> standard Prisma engine.
 * Override with PRISMA_NEON_ADAPTER=true|false.
 */
function shouldUseNeon(url: string): boolean {
  const flag = process.env.PRISMA_NEON_ADAPTER;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return /\.neon\.tech(:\d+)?(\/|$|\?)/i.test(url) || /@[^/]*neon\.tech/i.test(url);
}

function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL ?? "";
  const log: Array<"error" | "warn"> = process.env.NODE_ENV === "development" ? ["error", "warn"] : [];
  if (url && shouldUseNeon(url)) {
    // Node runtime: give the Neon driver a WebSocket implementation (Node < 22 has no global WebSocket).
    neonConfig.webSocketConstructor = ws;
    const pool = new Pool({ connectionString: url });
    const adapter = new PrismaNeon(pool);
    return new PrismaClient({ adapter, log });
  }
  return new PrismaClient({ log });
}

const globalForPrisma = globalThis as unknown as { __tkPrisma?: PrismaClient };

export const prisma: PrismaClient = globalForPrisma.__tkPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.__tkPrisma = prisma;

export type { PrismaClient } from "@prisma/client";
export { Prisma } from "@prisma/client";
