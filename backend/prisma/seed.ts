/**
 * Seed script: creates an admin + demo user, a couple of stores, and one
 * completed audit with issues so the dashboard isn't empty on first run.
 *
 *   npm run prisma:seed
 *
 * Demo credentials:
 *   admin@shopaudit.local / admin12345  (ADMIN)
 *   demo@shopaudit.local  / demo12345   (PRO)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminHash = await bcrypt.hash("admin12345", 10);
  const demoHash = await bcrypt.hash("demo12345", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@shopaudit.local" },
    update: {},
    create: {
      email: "admin@shopaudit.local",
      passwordHash: adminHash,
      name: "Адміністратор",
      role: "ADMIN",
    },
  });

  const demo = await prisma.user.upsert({
    where: { email: "demo@shopaudit.local" },
    update: {},
    create: {
      email: "demo@shopaudit.local",
      passwordHash: demoHash,
      name: "Демо Користувач",
      role: "PRO",
      telegramUsername: "demo_user",
    },
  });

  // Stores for the demo user
  const store = await prisma.store.create({
    data: {
      userId: demo.id,
      name: "Books to Scrape",
      url: "https://books.toscrape.com",
      productsCount: 1000,
    },
  });

  await prisma.store.create({
    data: {
      userId: demo.id,
      name: "Demo Shop",
      url: "https://example.com",
      sitemapUrl: "https://example.com/sitemap.xml",
      productsCount: 0,
    },
  });

  // One completed audit with sample issues
  const audit = await prisma.audit.create({
    data: {
      storeId: store.id,
      userId: demo.id,
      status: "COMPLETED",
      mode: "SPIDER",
      score: 78,
      grade: "Добре",
      pagesTotal: 25,
      pagesWithIssues: 18,
      issuesCount: 5,
      criticalCount: 2,
      warningCount: 2,
      infoCount: 1,
      startedAt: new Date(Date.now() - 4 * 60_000),
      finishedAt: new Date(),
    },
  });

  await prisma.issue.createMany({
    data: [
      {
        auditId: audit.id,
        pageUrl: "https://books.toscrape.com/catalogue/page-2.html",
        type: "missing_meta_description",
        severity: "CRITICAL",
        message: "Відсутній meta description",
      },
      {
        auditId: audit.id,
        pageUrl: "https://books.toscrape.com/catalogue/category/books_1/index.html",
        type: "broken_link",
        severity: "CRITICAL",
        message: "3 битих посилань (4xx/5xx)",
      },
      {
        auditId: audit.id,
        pageUrl: "https://books.toscrape.com/index.html",
        type: "image_no_alt",
        severity: "WARNING",
        message: "20 з 20 зображень без атрибута alt",
      },
      {
        auditId: audit.id,
        pageUrl: "https://books.toscrape.com/index.html",
        type: "title_length",
        severity: "WARNING",
        message: "Довжина <title> = 8 (рекомендовано 10–70 символів)",
      },
      {
        auditId: audit.id,
        pageUrl: "https://books.toscrape.com/index.html",
        type: "no_schema_org",
        severity: "INFO",
        message: "Відсутня Schema.org розмітка",
      },
    ],
  });

  // eslint-disable-next-line no-console
  console.log("✅ Seed complete:", {
    admin: admin.email,
    demo: demo.email,
    store: store.name,
    audit: audit.id,
  });
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
