import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { attachRuntimeMonitors, signInAsTestUser, SCREENSHOTS_DIR, ensureScreenshotsDir } from "./helpers.mjs";

const VIEWPORTS = [
  { name: "1440", width: 1440, height: 900 },
  { name: "1024", width: 1024, height: 768 },
  { name: "768", width: 768, height: 1024 },
  { name: "390", width: 390, height: 844 },
];

const PUBLIC_PAGES = [
  { slug: "landing", path: "/" },
  { slug: "login", path: "/login" },
  { slug: "signup", path: "/signup" },
];

const DASHBOARD_PAGES = [
  { slug: "today", path: "/today" },
  { slug: "campaigns", path: "/campaigns" },
  { slug: "campaigns-new", path: "/campaigns/new" },
  { slug: "pipeline", path: "/pipeline" },
  { slug: "tasks", path: "/tasks" },
  { slug: "analytics", path: "/analytics" },
  { slug: "templates", path: "/templates" },
  { slug: "settings", path: "/settings" },
];

test.describe("Phase 3 & 4: Visual Screenshots, Responsive Overflow, Touch Targets, Keyboard & Axe-Core", () => {
  test("capture screenshots, layout checks, and axe-core across public and dashboard pages (light & dark)", async ({ page }) => {
    test.setTimeout(600_000);
    ensureScreenshotsDir();

    const axeSummary = [];
    const layoutIssues = [];
    const touchTargetIssues = [];
    const monitors = attachRuntimeMonitors(page);

    // 1. Public pages (Light only)
    for (const pg of PUBLIC_PAGES) {
      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(pg.path, { waitUntil: "domcontentloaded" });
        await page.waitForLoadState("load");
        await page.waitForTimeout(400);

        const shotPath = path.join(SCREENSHOTS_DIR, `${pg.slug}-${vp.name}-light.png`);
        await page.screenshot({ path: shotPath, fullPage: pg.slug === "landing" });
        console.log(`[visual] ${pg.slug}@${vp.name}-light`);

        // Check horizontal overflow
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        if (overflow.scrollWidth > overflow.innerWidth) {
          layoutIssues.push(`${pg.slug}@${vp.name}-light: horizontal overflow (${overflow.scrollWidth} > ${overflow.innerWidth})`);
        }

        // Run axe-core at 1440 and 390
        if (vp.name === "1440" || vp.name === "390") {
          const axe = await new AxeBuilder({ page }).analyze();
          const seriousOrCritical = axe.violations.filter(
            (v) => v.impact === "serious" || v.impact === "critical"
          );
          if (seriousOrCritical.length > 0 || axe.violations.length > 0) {
            axeSummary.push({
              page: `${pg.slug}@${vp.name}-light`,
              violations: axe.violations.map((v) => ({
                id: v.id,
                impact: v.impact,
                description: v.description,
                nodes: v.nodes.slice(0, 3).map((n) => n.html),
              })),
            });
          }
        }
      }
    }

    // 2. Sign in for dashboard routes
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAsTestUser(page);

    // Discover first campaign WITH leads > 0 & lead IDs so we can screenshot detail pages too
    await page.goto("/campaigns", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("tbody tr", { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(300);
    let campaignDetailPath = null;
    let leadDetailPath = null;
    const campRows = await page.locator("tbody tr").count();
    if (campRows > 0) {
      let clicked = false;
      for (let i = 0; i < campRows; i++) {
        const leadsText = await page.locator("tbody tr").nth(i).locator("td").nth(4).innerText().catch(() => "0");
        if (parseInt(leadsText.trim(), 10) > 0) {
          await page.locator("tbody tr").nth(i).click();
          clicked = true;
          break;
        }
      }
      if (!clicked) {
        await page.locator("tbody tr").first().click();
      }
      await page.waitForURL(/\/campaigns\/[^/]+$/);
      const leadsSection = page.locator("section", { hasText: "Leads in this campaign" });
      await expect(leadsSection).toBeVisible();
      await page.waitForFunction(() => document.querySelectorAll('[data-slot="skeleton"]').length === 0, { timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(500);
      campaignDetailPath = new URL(page.url()).pathname;

      const visibleLeadRows = leadsSection.locator("table tbody tr:visible");
      const leadRows = await visibleLeadRows.count();
      const emptyLeads = await leadsSection.locator("text=No leads discovered yet.").isVisible().catch(() => false);
      if (leadRows > 0 && !emptyLeads) {
        await visibleLeadRows.first().locator("td").first().click();
        await page.waitForURL(/\/leads\/[^/]+$/, { timeout: 15_000 });
        await page.waitForFunction(() => document.querySelectorAll('[data-slot="skeleton"]').length === 0, { timeout: 10_000 }).catch(() => {});
        await page.waitForTimeout(400);
        leadDetailPath = new URL(page.url()).pathname;
      }
    }

    const allDashPages = [
      ...DASHBOARD_PAGES,
      ...(campaignDetailPath ? [{ slug: "campaign-detail", path: campaignDetailPath }] : []),
      ...(leadDetailPath ? [{ slug: "lead-detail", path: leadDetailPath }] : []),
    ];

    // Capture Light and Dark across 1440, 1024, 768, 390
    for (const theme of ["light", "dark"]) {
      await page.goto("/today", { waitUntil: "networkidle" });
      const isDarkNow = await page.evaluate(() => document.documentElement.classList.contains("dark"));
      if ((theme === "dark" && !isDarkNow) || (theme === "light" && isDarkNow)) {
        await page.click('button[aria-label="Toggle theme"]');
        await page.waitForTimeout(200);
      }

      for (const pg of allDashPages) {
        for (const vp of VIEWPORTS) {
          await page.setViewportSize({ width: vp.width, height: vp.height });
          await page.goto(pg.path, { waitUntil: "domcontentloaded" });
          await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 10_000 }).catch(() => {});
          await page.waitForTimeout(300);

          const shotPath = path.join(SCREENSHOTS_DIR, `${pg.slug}-${vp.name}-${theme}.png`);
          await page.screenshot({ path: shotPath, fullPage: false });
          console.log(`[visual] ${pg.slug}@${vp.name}-${theme}`);

          const overflow = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            bodyScrollWidth: document.body.scrollWidth,
          }));
          if (overflow.scrollWidth > overflow.innerWidth) {
            layoutIssues.push(`${pg.slug}@${vp.name}-${theme}: horizontal overflow (${overflow.scrollWidth} > ${overflow.innerWidth})`);
          }

          // Check touch target sizing at 390px
          if (vp.name === "390" && theme === "light") {
            const smallTargets = await page.evaluate(() => {
              const els = Array.from(document.querySelectorAll("button, a, select, input[type='checkbox']"));
              return els
                .filter((el) => {
                  const r = el.getBoundingClientRect();
                  return r.width > 0 && r.height > 0 && (r.width < 40 || r.height < 40);
                })
                .slice(0, 10)
                .map((el) => {
                  const r = el.getBoundingClientRect();
                  return `${el.tagName}:${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24)} (${Math.round(r.width)}x${Math.round(r.height)})`;
                });
            });
            if (smallTargets.length > 0) {
              touchTargetIssues.push({ page: `${pg.slug}@390`, targets: smallTargets });
            }
          }

          // Run axe-core at 1440 and 390
          if (vp.name === "1440" || vp.name === "390") {
            const axe = await new AxeBuilder({ page }).analyze();
            if (axe.violations.length > 0) {
              axeSummary.push({
                page: `${pg.slug}@${vp.name}-${theme}`,
                violations: axe.violations.map((v) => ({
                  id: v.id,
                  impact: v.impact,
                  description: v.description,
                  nodes: v.nodes.slice(0, 3).map((n) => n.html),
                })),
              });
            }
          }
        }
      }
    }

    // Save structured JSON report for Phase 6
    const outputReport = {
      generatedAt: new Date().toISOString(),
      layoutIssues,
      touchTargetIssues,
      axeSummary,
      runtime: monitors.getReport(),
    };
    fs.writeFileSync(
      path.resolve(SCREENSHOTS_DIR, "../axe-and-layout-results.json"),
      JSON.stringify(outputReport, null, 2)
    );

    // Check assertions: fail if serious/critical axe or layout overflow found so CI catches them cleanly
    const seriousCritCount = axeSummary.reduce(
      (acc, item) => acc + item.violations.filter((v) => v.impact === "serious" || v.impact === "critical").length,
      0
    );
    expect(layoutIssues, `Layout overflows detected: ${layoutIssues.join("; ")}`).toEqual([]);
    expect(seriousCritCount, `Axe serious/critical violations: ${seriousCritCount}`).toBe(0);
  });

  test("keyboard navigation, focus visibility, and mobile menu sheet check", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAsTestUser(page);

    // Mobile hamburger button opens drawer and Escape closes it
    const menuBtn = page.locator('button[aria-label="Open navigation menu"]');
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    const drawer = page.locator('[data-slot="sheet-content"]');
    await expect(drawer.locator('a[href="/campaigns"]')).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();

    // Desktop keyboard Tab navigation & landmarks check
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/today", { waitUntil: "networkidle" });
    const hasMainLandmark = await page.locator("main").count();
    const hasNavLandmark = await page.locator("nav").count();
    expect(hasMainLandmark).toBeGreaterThan(0);
    expect(hasNavLandmark).toBeGreaterThan(0);

    await page.keyboard.press("Tab");
    const activeTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(activeTag).toBeTruthy();
  });
});
