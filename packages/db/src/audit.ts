import { Prisma } from "@prisma/client";
import { prisma } from "./client";

/** Never throws: audit logging must not break the action it records. */
export async function logAudit(action: string, entity: string, metadata?: Record<string, unknown>): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: { action, entity, metadata: metadata ? (metadata as Prisma.InputJsonValue) : undefined },
    });
  } catch (err) {
    console.error("[audit] failed to write log", action, entity, err);
  }
}
