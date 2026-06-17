/**
 * Shared types for the audit engine.
 */
export type Severity = "CRITICAL" | "WARNING" | "INFO";

export interface Finding {
  pageUrl: string;
  type: string;
  severity: Severity;
  message: string;
}

export interface PageResult {
  url: string;
  status: number | null;
  ok: boolean;
  findings: Finding[];
  error?: string;
}

export interface AuditResult {
  pagesTotal: number;
  pagesWithIssues: number;
  findings: Finding[];
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  score: number; // 0..100
  grade: string;
}

/** Human-readable labels for issue types (used by API / UI). */
export const ISSUE_LABELS: Record<string, string> = {
  missing_title: "Відсутній <title>",
  title_length: "Довжина <title>",
  missing_meta_description: "Відсутній meta description",
  missing_h1: "Відсутній H1",
  multiple_h1: "Декілька H1",
  image_no_alt: "Зображення без alt",
  broken_link: "Биті посилання (4xx/5xx)",
  no_https: "Сторінка не на HTTPS",
  missing_canonical: "Відсутній canonical",
  missing_og: "Відсутня Open Graph розмітка",
  no_schema_org: "Відсутня Schema.org розмітка",
  slow_response: "Повільна відповідь сервера",
  // Phase 1 additions (Part 3)
  incomplete_product_schema: "Неповна Schema.org Product",
  noindex_page: "Сторінка закрита від індексації",
  missing_viewport: "Відсутній viewport (мобільні)",
  hreflang_issue: "Проблема з hreflang",
  thin_content: "Тонкий контент",
  redirect_chain: "Ланцюжок редиректів",
  no_compression: "Без стиснення (gzip/br)",
  large_image: "Завеликі зображення",
};
