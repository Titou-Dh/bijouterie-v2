import { prisma } from "@/lib/prisma";
import { AuditAction } from "@/generated/prisma/client";

interface AuditLogInput {
  action: AuditAction;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
  userId?: string;
  ipAddress?: string;
}

export async function createAuditLog(input: AuditLogInput) {
  return prisma.auditLog.create({
    data: {
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      details: input.details ? JSON.stringify(input.details) : null,
      userId: input.userId,
      ipAddress: input.ipAddress,
    },
  });
}
