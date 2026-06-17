/**
 * Report content helpers (per the DoctorKeeper-style report redesign):
 * business-impact texts per check type, the prioritised action plan,
 * the generated executive verdict and small formatting utilities.
 */
import type { Audit, AuditSummary, Severity, TypeSummary } from "@/types/api";

/** Business impact («Вплив») shown under each issue type. */
export const IMPACT_BY_TYPE: Record<string, string> = {
  missing_title: "Google підставляє випадковий текст у пошуку замість заголовку — покупці рідше клікають на ваші товари.",
  title_length: "Заголовок обрізається у результатах пошуку — ключові слова губляться, менше кліків.",
  missing_meta_description: "Без опису пошуковик сам вибирає текст під посилання — нижча клікабельність у видачі.",
  missing_h1: "Без головного заголовку пошуковику важче зрозуміти тему сторінки — слабші позиції.",
  multiple_h1: "Кілька головних заголовків плутають пошуковика щодо теми сторінки.",
  image_no_alt: "Фото товарів без підпису невидимі для Google Images — безкоштовне джерело трафіку не працює.",
  broken_link: "Биті посилання відлякують покупців і змушують пошукові системи рідше відвідувати сайт.",
  no_https: "Сторінки без захисту позначаються «небезпечними» у браузері — відлякують покупців і знижують позиції.",
  missing_canonical: "Фільтри та параметри (?колір=, ?розмір=) створюють дублікати сторінок — розмивають позиції у пошуку.",
  missing_og: "Без прев'ю-зображення посилання в месенджерах і соцмережах виглядає порожньо — менше переходів.",
  no_schema_org: "Без розмітки Google не показує ціну, наявність і рейтинг прямо у результатах пошуку.",
  slow_response: "Повільний сайт губить покупців: 53% йдуть, якщо сторінка не завантажилась за 3 секунди.",
  incomplete_product_schema: "Неповна розмітка товару — Google не покаже ціну й наявність у результатах пошуку.",
  noindex_page: "Ця сторінка невидима для пошукових систем — її просто не існує для покупців з Google.",
  missing_viewport: "Без мобільного метатегу покупці на телефонах бачать зламану сторінку — Google це штрафує.",
  hreflang_issue: "Помилки в мовних налаштуваннях можуть показувати неправильну версію сайту іноземним покупцям.",
  thin_content: "Замало тексту — сторінці нічим конкурувати у пошуку за запитами покупців.",
  redirect_chain: "Довгі ланцюжки переадресацій уповільнюють завантаження і знижують позиції.",
  no_compression: "Без стиснення файлів сторінки завантажуються повільніше — особливо на мобільних пристроях.",
  large_image: "Важкі фото уповільнюють показ картки товару — кожна зайва секунда коштує ~7% конверсії.",
};

/** Action-plan entry per check type («Пріоритетний план дій»). */
const PLAN_BY_TYPE: Record<
  string,
  { action: string; advice: string; effort: string; timeEstimate?: string }
> = {
  noindex_page: {
    action: "Відкрити сторінки для індексації",
    advice: "Прибрати noindex з товарних сторінок — без цього їх не існує для пошуку.",
    effort: "низькі",
    timeEstimate: "~5 хв",
  },
  no_https: {
    action: "Перевести сайт на HTTPS",
    advice: "Сертифікат + редирект 301 з http. Прямий вплив на довіру та ранжування.",
    effort: "середні",
    timeEstimate: "~1–2 год",
  },
  broken_link: {
    action: "Виправити биті посилання",
    advice: "Замінити або прибрати посилання з відповіддю 4xx/5xx.",
    effort: "середні",
    timeEstimate: "~2 год",
  },
  missing_title: {
    action: "Заповнити title через шаблон",
    advice: "Шаблон «{Назва товару} — {Бренд}» закриває всі сторінки одним правленням.",
    effort: "середні",
    timeEstimate: "~1 год",
  },
  missing_meta_description: {
    action: "Додати meta description через шаблон",
    advice: "Шаблонний опис із назвою, перевагою та CTA — 150–160 символів.",
    effort: "середні",
    timeEstimate: "~1 год",
  },
  no_schema_org: {
    action: "Додати Schema.org Product на весь каталог",
    advice: "JSON-LD у шаблоні товару закриває всі сторінки одразу та відкриває розширені сніпети.",
    effort: "середні",
    timeEstimate: "~2–4 год",
  },
  incomplete_product_schema: {
    action: "Доповнити розмітку Product",
    advice: "Додати price, availability, sku та rating у наявний JSON-LD.",
    effort: "низькі",
    timeEstimate: "~30 хв",
  },
  image_no_alt: {
    action: "Прописати alt для зображень",
    advice: "Автогенерація з назви товару в шаблоні — швидке покриття каталогу.",
    effort: "низькі",
    timeEstimate: "~30 хв",
  },
  title_length: {
    action: "Оптимізувати довжину title",
    advice: "Довести заголовки до 30–60 символів — кращий CTR у видачі.",
    effort: "середні",
    timeEstimate: "~1 год",
  },
  thin_content: {
    action: "Розширити короткі описи",
    advice: "Від 120 символів: склад, переваги, сценарії використання.",
    effort: "середні",
    timeEstimate: "~3+ год",
  },
  large_image: {
    action: "Стиснути важкі зображення",
    advice: "WebP/AVIF + ресайз до реальних розмірів відображення.",
    effort: "низькі",
    timeEstimate: "~1 год",
  },
  missing_canonical: {
    action: "Додати canonical у шаблон",
    advice: "Один тег у шаблоні усуває дублі через параметри URL.",
    effort: "низькі",
    timeEstimate: "~15 хв",
  },
  slow_response: {
    action: "Прискорити відповідь сервера",
    advice: "Кешування сторінок або CDN — мета < 1 секунди TTFB.",
    effort: "середні",
    timeEstimate: "~2–4 год",
  },
  missing_viewport: {
    action: "Додати meta viewport",
    advice: "Один рядок у <head> шаблону — коректний мобільний рендеринг.",
    effort: "низькі",
    timeEstimate: "~5 хв",
  },
};

const IMPACT_BY_SEVERITY: Record<Severity, string> = {
  CRITICAL: "дуже високий",
  WARNING: "високий",
  INFO: "середній",
};

export interface ActionItem {
  action: string;
  advice: string;
  effort: string;
  impact: string;
  count: number;
  timeEstimate?: string;
}

/** Top-N actions derived from the grouped issue types (most severe first). */
export function buildActionPlan(byType: TypeSummary[], max = 4): ActionItem[] {
  const items: ActionItem[] = [];
  for (const t of byType) {
    const plan = PLAN_BY_TYPE[t.type];
    items.push({
      action: plan?.action ?? `Виправити: ${t.label}`,
      advice: plan?.advice ?? `Проблема зачіпає ${t.pages} сторінок — перегляньте приклади у списку вище.`,
      effort: plan?.effort ?? "середні",
      impact: IMPACT_BY_SEVERITY[t.severity],
      count: t.count,
      timeEstimate: plan?.timeEstimate,
    });
    if (items.length >= max) break;
  }
  return items;
}

/** A type that covers (almost) the whole catalogue is likely a template issue. */
export function isTemplateWide(t: TypeSummary, pagesTotal: number): boolean {
  return pagesTotal >= 5 && t.pctPages >= 95;
}

/** Generated executive summary («Короткий висновок»). */
export function buildVerdict(
  audit: Pick<Audit, "score" | "pagesTotal" | "pagesWithIssues" | "issuesCount" | "criticalCount">,
  summary: Pick<AuditSummary, "byType" | "previousScore"> | null
): string {
  const parts: string[] = [];

  if (audit.criticalCount > 0) {
    parts.push(
      `${audit.criticalCount} ${audit.criticalCount === 1 ? "критична проблема заважає" : "критичних проблеми заважають"} вашому магазину отримувати максимум трафіку.`
    );
  } else if (audit.issuesCount > 0) {
    parts.push("Магазин працює нормально, але є конкретні точки зростання продажів і трафіку.");
  } else {
    parts.push("Чудово — жодних знайдених проблем у каталозі.");
  }

  if (audit.issuesCount > 0 && audit.pagesTotal > 0) {
    const pct = Math.round((audit.pagesWithIssues / audit.pagesTotal) * 100);
    parts.push(
      `${pct}% сторінок (${audit.pagesWithIssues} з ${audit.pagesTotal}) мають хоча б одну проблему, загалом — ${audit.issuesCount}.`
    );
  }

  if (summary?.previousScore != null && audit.score != null) {
    const d = audit.score - summary.previousScore;
    if (d > 0) parts.push(`Оцінка зросла з ${summary.previousScore} до ${audit.score} (+${d} п.) — прогрес є.`);
    else if (d < 0) parts.push(`Оцінка знизилася з ${summary.previousScore} до ${audit.score} (${d} п.).`);
    else parts.push(`Оцінка не змінилась: ${audit.score}/100.`);
  }

  const templateWide = summary?.byType.find((t) => isTemplateWide(t, audit.pagesTotal));
  if (templateWide) {
    parts.push(
      `Хороша новина: «${templateWide.label}» — шаблонна проблема. Одне виправлення автоматично закриє ${templateWide.pctPages}% уражених сторінок.`
    );
  }

  return parts.join(" ");
}

/** Low-effort, high-impact quick wins — ideal for immediate action. */
export function buildQuickWins(byType: TypeSummary[], max = 3): ActionItem[] {
  return buildActionPlan(byType, byType.length)
    .filter((a) => a.effort === "низькі")
    .slice(0, max);
}

/** "1 хв 15 с" from start/finish timestamps. */
export function formatDuration(startedAt: string | null, finishedAt: string | null): string | null {
  if (!startedAt || !finishedAt) return null;
  const sec = Math.max(0, Math.round((new Date(finishedAt).getTime() - new Date(startedAt).getTime()) / 1000));
  if (sec < 60) return `${sec} с`;
  return `${Math.floor(sec / 60)} хв ${sec % 60} с`;
}

/** Human report code like "A-20260603-2330" derived from the creation time. */
export function reportCode(createdAt: string): string {
  const d = new Date(createdAt);
  const p = (n: number) => String(n).padStart(2, "0");
  return `A-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}
