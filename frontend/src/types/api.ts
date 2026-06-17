// Shared API types (mirror the backend Prisma models / responses).

export type Role = "FREE" | "PRO" | "AGENCY" | "ADMIN";
export type AuditStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
export type AuditMode = "SITEMAP" | "SPIDER" | "SINGLE_PAGE" | "PLATFORM";
export type StorePlatform = "NONE" | "SHOPIFY" | "WOOCOMMERCE";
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
  gscSiteUrl?: string | null;
  ga4PropertyId?: string | null;
  platform?: StorePlatform;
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
  changesCount: number;
  errorMessage: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  shareToken?: string | null;
  createdAt: string;
  store?: { name: string; url: string };
}

export type TeamRole = "EDITOR" | "VIEWER";
export type TeamInviteStatus = "PENDING" | "ACTIVE";

export interface TeamMember {
  id: string;
  email: string;
  role: TeamRole;
  status: TeamInviteStatus;
  createdAt: string;
  member: { name: string | null; email: string } | null;
}

export interface TeamMembership {
  id: string;
  role: TeamRole;
  status: TeamInviteStatus;
  createdAt: string;
  owner: { id: string; name: string | null; email: string };
}

export interface Branding {
  brandName: string;
  logoUrl: string | null;
  color: string | null;
  updatedAt?: string;
}

export interface PublicReport {
  report: {
    storeName: string;
    storeUrl: string;
    score: number | null;
    grade: string | null;
    pagesTotal: number;
    criticalCount: number;
    warningCount: number;
    infoCount: number;
    finishedAt: string | null;
    issues: { pageUrl: string; type: string; severity: Severity; message: string }[];
  };
  summary: Omit<AuditSummary, "previousScore" | "previousAt">;
  branding: { brandName: string; logoUrl: string | null; color: string };
}

export interface TypeSummary {
  type: string;
  label: string;
  severity: Severity;
  count: number;
  pages: number;
  pctPages: number;
  samples: string[];
}

export interface AuditSummary {
  byType: TypeSummary[];
  passed: { type: string; label: string }[];
  topPages: { pageUrl: string; count: number }[];
  previousScore: number | null;
  previousAt: string | null;
}

export type ChangeKind = "ADDED" | "REMOVED" | "PRICE" | "TITLE" | "META" | "CONTENT";

export interface PageChange {
  url: string;
  kind: ChangeKind;
  oldValue: string | null;
  newValue: string | null;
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

export interface PsiResult {
  strategy: "mobile" | "desktop";
  performanceScore: number | null;
  lcpMs: number | null;
  clsScore: number | null;
  fcpMs: number | null;
  tbtMs: number | null;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export type NotificationType = "SLACK" | "DISCORD";

export interface NotificationChannel {
  id: string;
  type: NotificationType;
  label: string | null;
  enabled: boolean;
  alertOnDown: boolean;
  notifyOnAudit: boolean;
  createdAt: string;
}

export interface GoogleStatus {
  configured: boolean;
  connected: boolean;
  email: string | null;
  scope: string | null;
}

export interface GscSite {
  siteUrl: string;
  permissionLevel: string;
}
export interface Ga4Property {
  property: string;
  displayName: string;
}
export interface IntegrationSources {
  sites: GscSite[];
  properties: Ga4Property[];
}

export interface GscSummary {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}
export interface Ga4Summary {
  sessions: number;
  totalUsers: number;
  conversions: number;
}
export interface IntegrationOverview {
  gsc: GscSummary | null;
  ga4: Ga4Summary | null;
  linked: { gscSiteUrl: string | null; ga4PropertyId: string | null };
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

export type MonitorType = "UPTIME" | "SSL" | "DOMAIN" | "SITEMAP";
export type MonitorState = "OK" | "WARNING" | "DOWN" | "UNKNOWN";

export interface Monitor {
  id: string;
  storeId: string;
  type: MonitorType;
  enabled: boolean;
  intervalMin: number;
  lastState: MonitorState;
  lastMessage: string | null;
  lastCheckedAt: string | null;
  nextRunAt: string | null;
  createdAt: string;
  store?: { name: string; url: string };
}

export interface MonitorCheck {
  id: string;
  monitorId: string;
  state: MonitorState;
  message: string;
  meta: Record<string, unknown> | null;
  createdAt: string;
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
