// Shared API types (mirror the backend Prisma models / responses).

export type Role = "FREE" | "PRO" | "AGENCY" | "ADMIN";
export type AuditStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
export type AuditMode = "SITEMAP" | "SPIDER" | "SINGLE_PAGE";
export type Severity = "CRITICAL" | "WARNING" | "INFO";
export type IssueStatus = "OPEN" | "FIXED" | "IGNORED";

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  telegramUsername: string | null;
}

export interface Store {
  id: string;
  name: string;
  url: string;
  sitemapUrl: string | null;
  productsCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: { audits: number };
  audits?: Pick<Audit, "id" | "status" | "score" | "grade" | "createdAt">[];
}

export interface Audit {
  id: string;
  storeId: string;
  status: AuditStatus;
  mode: AuditMode;
  score: number | null;
  grade: string | null;
  pagesTotal: number;
  pagesWithIssues: number;
  issuesCount: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  errorMessage: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  store?: { name: string; url: string };
}

export interface Issue {
  id: string;
  auditId: string;
  pageUrl: string;
  type: string;
  severity: Severity;
  message: string;
  status: IssueStatus;
  createdAt: string;
}

export interface QuickAuditResult {
  id: string;
  url: string;
  score: number;
  grade: string;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  summary: { pageUrl: string; type: string; severity: Severity; message: string }[];
}

export interface PaginatedMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginatedMeta;
}

export interface AnalyticsOverview {
  cards: {
    stores: number;
    audits: number;
    completedAudits: number;
    avgScore: number | null;
  };
  openIssuesBySeverity: { CRITICAL: number; WARNING: number; INFO: number };
  recentAudits: Audit[];
}
