import { z } from "zod";
import { paginationQuerySchema } from "../../utils/pagination";

export const startAuditSchema = z.object({
  storeId: z.string().cuid(),
});

export const quickAuditSchema = z.object({
  url: z.string().url("Введіть коректну адресу сайту"),
});

export const auditIdParam = z.object({ id: z.string().cuid() });

// List audits with extra filters on top of base pagination.
export const auditListQuery = paginationQuerySchema.extend({
  status: z.enum(["PENDING", "RUNNING", "COMPLETED", "FAILED"]).optional(),
  storeId: z.string().cuid().optional(),
});

// Issues list filters.
export const issueListQuery = paginationQuerySchema.extend({
  severity: z.enum(["CRITICAL", "WARNING", "INFO"]).optional(),
  type: z.string().max(60).optional(),
  status: z.enum(["OPEN", "FIXED", "IGNORED"]).optional(),
});

export const updateIssueSchema = z.object({
  status: z.enum(["OPEN", "FIXED", "IGNORED"]),
});

export const pageSpeedSchema = z.object({
  url: z.string().url("Введіть коректну адресу сайту"),
  strategy: z.enum(["mobile", "desktop"]).default("mobile"),
});

export type AuditListQuery = z.infer<typeof auditListQuery>;
export type IssueListQuery = z.infer<typeof issueListQuery>;
