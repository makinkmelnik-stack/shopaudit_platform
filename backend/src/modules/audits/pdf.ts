/**
 * Server-side PDF report (pdfkit + DejaVu Sans for Cyrillic).
 * Mirrors the redesigned report UI: brand header, health score with trend,
 * verdict, stat tiles, issues grouped by type with business impact, passed
 * checks, worst pages, prioritised action plan, legend and page footers.
 *
 * NOTE: impact/action texts intentionally mirror frontend `lib/report.ts` —
 * two renderers, same content. Update both when adding new check types.
 */
import PDFDocument from "pdfkit";
import type { AuditSummary, TypeSummary } from "../../audit-engine/summary";

const FONT = require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans.ttf");
const FONT_BOLD = require.resolve("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf");

const INK = "#0f172a";
const MUTED = "#64748b";
const SEVERITY_COLORS = { CRITICAL: "#dc2626", WARNING: "#d97706", INFO: "#2563eb" } as const;

const IMPACT_BY_TYPE: Record<string, string> = {
  missing_title: "Без <title> сторінка втрачає клікабельність — Google підставляє довільний текст у видачу.",
  title_length: "Закороткий або задовгий title обрізається у видачі та знижує CTR.",
  missing_meta_description: "Без meta description пошуковик генерує сніпет сам — нижча клікабельність у видачі.",
  missing_h1: "Без H1 пошуковику складніше визначити тему сторінки — слабший релевантний сигнал.",
  multiple_h1: "Кілька H1 розмивають структуру сторінки для пошуковика.",
  image_no_alt: "Зображення без alt не індексуються в Google Images і шкодять доступності.",
  broken_link: "Биті посилання втрачають користувачів, конверсію та краулінговий бюджет.",
  no_https: "HTTP-сторінки позначаються «незахищеними» — відлякують покупців і знижують ранжування.",
  missing_canonical: "Без canonical параметричні URL створюють дублі в індексі.",
  missing_og: "Без Open Graph посилання в соцмережах показується без прев'ю — менше переходів.",
  no_schema_org: "Без Schema.org немає розширених сніпетів (ціна, наявність, рейтинг) у видачі Google.",
  slow_response: "Повільна відповідь сервера погіршує Core Web Vitals, конверсію та позиції.",
  incomplete_product_schema: "Неповна розмітка Product — Google не покаже ціну й наявність у сніпеті.",
  noindex_page: "Сторінку закрито від індексації — вона не з'являється в пошуку.",
  missing_viewport: "Без viewport сторінка ламається на мобільних — мінус у mobile-first індексації.",
  hreflang_issue: "Помилки hreflang плутають пошуковик щодо мовних версій сторінок.",
  thin_content: "Замало тексту — сторінці немає чим ранжуватися за запитами.",
  redirect_chain: "Ланцюжки редиректів сповільнюють завантаження і втрачають вагу посилань.",
  no_compression: "Без gzip/brotli сторінки завантажуються повільніше.",
  large_image: "Важкі зображення гальмують LCP — повільне завантаження картки товару.",
};

const PLAN_BY_TYPE: Record<string, { action: string; advice: string; effort: string }> = {
  noindex_page: { action: "Відкрити сторінки для індексації", advice: "Прибрати noindex з товарних сторінок.", effort: "низькі" },
  no_https: { action: "Перевести сайт на HTTPS", advice: "Сертифікат + редирект 301 з http.", effort: "середні" },
  broken_link: { action: "Виправити биті посилання", advice: "Замінити або прибрати посилання з відповіддю 4xx/5xx.", effort: "середні" },
  missing_title: { action: "Заповнити title через шаблон", advice: "Шаблон «{Назва товару} — {Бренд}» закриває всі сторінки одразу.", effort: "середні" },
  missing_meta_description: { action: "Додати meta description через шаблон", advice: "Шаблонний опис із назвою, перевагою та CTA — 150–160 символів.", effort: "середні" },
  no_schema_org: { action: "Додати Schema.org Product на весь каталог", advice: "JSON-LD у шаблоні товару відкриває розширені сніпети.", effort: "середні" },
  incomplete_product_schema: { action: "Доповнити розмітку Product", advice: "Додати price, availability, sku та rating у JSON-LD.", effort: "низькі" },
  image_no_alt: { action: "Прописати alt для зображень", advice: "Автогенерація з назви товару в шаблоні.", effort: "низькі" },
  title_length: { action: "Оптимізувати довжину title", advice: "Довести заголовки до 30–60 символів.", effort: "середні" },
  thin_content: { action: "Розширити короткі описи", advice: "Від 120 символів: склад, переваги, сценарії використання.", effort: "середні" },
  large_image: { action: "Стиснути важкі зображення", advice: "WebP/AVIF + ресайз до реальних розмірів.", effort: "низькі" },
  missing_canonical: { action: "Додати canonical у шаблон", advice: "Один тег у шаблоні усуває дублі через параметри URL.", effort: "низькі" },
  slow_response: { action: "Прискорити відповідь сервера", advice: "Кешування сторінок або CDN — мета < 1 c TTFB.", effort: "середні" },
  missing_viewport: { action: "Додати meta viewport", advice: "Один рядок у <head> шаблону.", effort: "низькі" },
};

const IMPACT_BY_SEVERITY = { CRITICAL: "дуже високий", WARNING: "високий", INFO: "середній" } as const;

export interface PdfReportData {
  storeName: string;
  storeUrl: string;
  createdAt: Date;
  startedAt: Date | null;
  finishedAt: Date | null;
  score: number | null;
  grade: string | null;
  pagesTotal: number;
  pagesWithIssues: number;
  issuesCount: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  summary: AuditSummary & { previousScore: number | null; previousAt: Date | null };
  brand: { name: string; color: string };
}

const fmtDate = (d: Date) =>
  d.toLocaleString("uk-UA", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

function scoreColor(score: number | null): string {
  if (score == null) return MUTED;
  if (score >= 80) return "#059669";
  if (score >= 50) return "#d97706";
  return "#dc2626";
}

function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname.length > 1 ? u.pathname : u.hostname;
  } catch {
    return url;
  }
}

/** Add a page if fewer than `need` points remain below the cursor. */
function ensure(doc: PDFKit.PDFDocument, need: number) {
  if (doc.y > doc.page.height - doc.page.margins.bottom - need) doc.addPage();
}

function sectionTitle(doc: PDFKit.PDFDocument, title: string, subtitle?: string, color = INK) {
  ensure(doc, 90);
  doc.moveDown(1.2);
  doc.font(FONT_BOLD).fontSize(13).fillColor(color).text(title, { continued: Boolean(subtitle) });
  if (subtitle) doc.font(FONT).fontSize(9).fillColor(MUTED).text(`   ${subtitle}`);
  doc.moveDown(0.4);
}

export function buildAuditPdf(data: PdfReportData): PDFKit.PDFDocument {
  const doc = new PDFDocument({ size: "A4", margins: { top: 52, bottom: 56, left: 52, right: 52 }, bufferPages: true });
  const accent = /^#[0-9a-fA-F]{6}$/.test(data.brand.color) ? data.brand.color : "#2563eb";
  const W = doc.page.width - doc.page.margins.left - doc.page.margins.right;

  // ── Header ──
  doc.rect(0, 0, doc.page.width, 6).fill(accent);
  doc.fillColor(INK).font(FONT_BOLD).fontSize(13).text(data.brand.name, 52, 30, { continued: true });
  doc.font(FONT).fontSize(10).fillColor(MUTED).text("  ·  автоматичний аудит каталогу");
  doc.moveDown(0.6);
  doc.font(FONT_BOLD).fontSize(21).fillColor(INK).text(`Звіт аудиту: ${data.storeName}`);
  const durSec =
    data.startedAt && data.finishedAt
      ? Math.max(0, Math.round((data.finishedAt.getTime() - data.startedAt.getTime()) / 1000))
      : null;
  const meta = [
    `Дата перевірки: ${fmtDate(data.createdAt)}`,
    durSec != null ? `Тривалість: ${durSec >= 60 ? `${Math.floor(durSec / 60)} хв ${durSec % 60} с` : `${durSec} с`}` : null,
    data.summary.previousAt ? `Попередній аудит: ${fmtDate(data.summary.previousAt)}` : null,
  ].filter(Boolean);
  doc.font(FONT).fontSize(8.5).fillColor(MUTED).text(meta.join("  ·  "));
  doc.text(data.storeUrl, { link: data.storeUrl, underline: false });

  // ── Health score + trend ──
  doc.moveDown(0.8);
  const scoreY = doc.y;
  doc.font(FONT_BOLD).fontSize(42).fillColor(scoreColor(data.score)).text(data.score != null ? `${data.score}` : "—", 52, scoreY, { continued: true });
  doc.fontSize(14).fillColor(MUTED).text("/100");
  doc.font(FONT_BOLD).fontSize(8).fillColor(MUTED).text("ЗДОРОВ'Я КАТАЛОГУ", 52, doc.y + 1, { characterSpacing: 1 });
  if (data.summary.previousScore != null && data.score != null) {
    const d = data.score - data.summary.previousScore;
    const txt =
      d === 0
        ? `без змін (було ${data.summary.previousScore})`
        : `${d > 0 ? "▲" : "▼"} було ${data.summary.previousScore} — ${d > 0 ? "покращення" : "погіршення"} на ${Math.abs(d)} п.`;
    doc.font(FONT).fontSize(9).fillColor(d > 0 ? "#059669" : d < 0 ? "#dc2626" : MUTED).text(txt, 52, doc.y + 4);
  }

  // ── Verdict ──
  doc.moveDown(1);
  doc.font(FONT_BOLD).fontSize(12).fillColor(INK).text("Короткий висновок");
  doc.moveDown(0.2);
  const verdictParts: string[] = [];
  if (data.criticalCount > 0) verdictParts.push("Каталог потребує термінового втручання.");
  else if (data.issuesCount > 0) verdictParts.push("Стан задовільний, але є помітні точки росту.");
  else verdictParts.push("Каталог у відмінному стані — критичних проблем не знайдено.");
  if (data.issuesCount > 0)
    verdictParts.push(`${data.pagesWithIssues} із ${data.pagesTotal} сторінок мають принаймні одну проблему, всього — ${data.issuesCount}.`);
  const wide = data.summary.byType.find((t) => data.pagesTotal >= 5 && t.pctPages >= 95);
  if (wide)
    verdictParts.push(`Головна причина, ймовірно, шаблонна: «${wide.label}» охоплює ${wide.pctPages}% сторінок — виправлення в шаблоні закриє всі випадки одразу.`);
  doc.font(FONT).fontSize(9.5).fillColor(INK).text(verdictParts.join(" "), { width: W, lineGap: 2 });

  // ── Stat tiles ──
  doc.moveDown(0.8);
  const tiles: [string, string][] = [
    [String(data.pagesTotal), "сторінок перевірено"],
    [`${data.pagesWithIssues} (${data.pagesTotal ? Math.round((data.pagesWithIssues / data.pagesTotal) * 100) : 0}%)`, "з проблемами"],
    [String(data.issuesCount), "усього проблем"],
    [String(data.criticalCount), "критичних"],
  ];
  const tileW = W / 4;
  const tileY = doc.y;
  tiles.forEach(([value, label], i) => {
    const x = 52 + i * tileW;
    doc.font(FONT_BOLD).fontSize(15).fillColor(i === 3 && data.criticalCount > 0 ? "#dc2626" : INK).text(value, x, tileY, { width: tileW - 8 });
    doc.font(FONT).fontSize(7.5).fillColor(MUTED).text(label, x, doc.y, { width: tileW - 8 });
  });
  doc.x = 52;
  doc.y = tileY + 34;

  // ── Issue type groups by severity ──
  const sections: { severity: keyof typeof SEVERITY_COLORS; title: string; subtitle: string }[] = [
    { severity: "CRITICAL", title: "Критичні проблеми", subtitle: "потребують негайних дій" },
    { severity: "WARNING", title: "Попередження", subtitle: "впливають на SEO та конверсію" },
    { severity: "INFO", title: "Інформаційні", subtitle: "бажано виправити" },
  ];
  for (const s of sections) {
    const items = data.summary.byType.filter((t) => t.severity === s.severity);
    if (items.length === 0) continue;
    sectionTitle(doc, s.title, s.subtitle, SEVERITY_COLORS[s.severity]);
    for (const t of items) renderType(doc, t, data.pagesTotal, W);
  }

  // ── Passed checks ──
  if (data.summary.passed.length > 0) {
    sectionTitle(doc, "Що працює добре");
    doc.font(FONT).fontSize(9).fillColor(INK);
    for (const p of data.summary.passed) {
      ensure(doc, 16);
      doc.fillColor("#059669").text("✓ ", { continued: true }).fillColor(MUTED).text(p.label);
    }
  }

  // ── Top pages ──
  if (data.summary.topPages.length > 0) {
    sectionTitle(doc, "Найпроблемніші сторінки");
    doc.font(FONT).fontSize(9);
    for (const p of data.summary.topPages) {
      ensure(doc, 16);
      doc.fillColor(INK).text(`${shortUrl(p.pageUrl)}`, { continued: true }).fillColor(MUTED).text(`  —  ${p.count} проблем`);
    }
  }

  // ── Action plan ──
  const plan = data.summary.byType.slice(0, 4);
  if (plan.length > 0) {
    sectionTitle(doc, "Пріоритетний план дій");
    plan.forEach((t, i) => {
      ensure(doc, 60);
      const entry = PLAN_BY_TYPE[t.type];
      doc.font(FONT_BOLD).fontSize(10).fillColor(accent).text(`${i + 1}. `, { continued: true }).fillColor(INK).text(entry?.action ?? `Виправити: ${t.label}`);
      doc.font(FONT).fontSize(9).fillColor(MUTED).text(entry?.advice ?? `Зачіпає ${t.pages} сторінок — див. приклади вище.`, { indent: 14, width: W - 14 });
      doc.font(FONT).fontSize(8).fillColor(MUTED).text(`Зусилля: ${entry?.effort ?? "середні"}  ·  Вплив: ${IMPACT_BY_SEVERITY[t.severity]}`, { indent: 14 });
      doc.moveDown(0.4);
    });
  }

  // ── Legend ──
  sectionTitle(doc, "Як читати звіт");
  doc.font(FONT).fontSize(8).fillColor(MUTED).text(
    "Критичні — блокують продажі чи індексацію, виправляти першими. Попередження — недоотриманий трафік і конверсія. " +
      "Інформаційні — точки росту, не терміново. Здоров'я каталогу — зважена оцінка 0–100 (критичні проблеми важать більше). " +
      "Динаміка рахується відносно попереднього аудиту.",
    { width: W, lineGap: 1.5 }
  );
  doc.moveDown(0.6);
  doc.font(FONT).fontSize(8).fillColor(MUTED).text(`Звіт згенеровано автоматично · ${data.brand.name}`);

  // ── Page footers ──
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.font(FONT).fontSize(7.5).fillColor(MUTED);
    const y = doc.page.height - 36;
    doc.text(`${data.brand.name} · Аудит ${data.storeName}`, 52, y, { lineBreak: false });
    doc.text(`Стор. ${i - range.start + 1} / ${range.count}`, doc.page.width - 152, y, { width: 100, align: "right", lineBreak: false });
  }

  return doc;
}

function renderType(doc: PDFKit.PDFDocument, t: TypeSummary, pagesTotal: number, W: number) {
  ensure(doc, 70);
  doc.font(FONT_BOLD).fontSize(10).fillColor(INK).text(t.label, { continued: true });
  doc.font(FONT).fontSize(8.5).fillColor(MUTED).text(
    `   ${t.pages} стор.${pagesTotal > 0 ? ` · ${t.pctPages}%` : ""} · ${t.count} випадків`
  );
  const impact = IMPACT_BY_TYPE[t.type];
  if (impact) {
    doc.font(FONT).fontSize(8.5).fillColor(MUTED).text(`Вплив: ${impact}`, { indent: 10, width: W - 10, lineGap: 1 });
  }
  if (pagesTotal >= 5 && t.pctPages >= 95) {
    doc.font(FONT).fontSize(8).fillColor("#b45309").text(
      `Охоплює ${t.pctPages}% сторінок — найімовірніше, проблема в шаблоні: одне виправлення закриє всі випадки.`,
      { indent: 10, width: W - 10 }
    );
  }
  if (t.samples.length > 0) {
    const extra = t.pages - t.samples.length;
    doc.font(FONT).fontSize(8).fillColor(MUTED).text(
      `Приклади: ${t.samples.map(shortUrl).join(", ")}${extra > 0 ? `  (+${extra})` : ""}`,
      { indent: 10, width: W - 10 }
    );
  }
  doc.moveDown(0.5);
}
