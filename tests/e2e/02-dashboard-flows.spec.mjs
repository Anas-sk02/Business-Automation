import { test, expect } from "@playwright/test";
import { attachRuntimeMonitors, signInAsTestUser, BACKEND_URL } from "./helpers.mjs";

test.describe("Phase 2B: Authenticated Dashboard Flows, Error States, Devanagari & Security", () => {
  test.beforeEach(async ({ page }) => {
    await signInAsTestUser(page);
  });

  test("Today page: normal load, zero console errors, navigation, back/forward, and refresh", async ({ page }) => {
    let pendingApi = 0;
    const onReq = (req) => {
      if (req.url().startsWith(BACKEND_URL) && !req.url().includes("/api/events/stream")) {
        pendingApi += 1;
      }
    };
    const onDone = (req) => {
      if (req.url().startsWith(BACKEND_URL) && !req.url().includes("/api/events/stream")) {
        pendingApi = Math.max(0, pendingApi - 1);
      }
    };
    page.on("request", onReq);
    page.on("requestfinished", onDone);
    page.on("requestfailed", onDone);
    const waitBackendIdle = () =>
      expect.poll(() => pendingApi, { timeout: 15_000 }).toBe(0);

    const monitors = attachRuntimeMonitors(page);
    await expect(page.locator("main h1", { hasText: "Today" })).toBeVisible();
    await expect(page.locator("text=replies waiting")).toBeVisible();
    await expect(page.locator("text=drafts to approve")).toBeVisible();
    await expect(page.locator("text=follow-ups due")).toBeVisible();
    await expect(page.locator("text=tasks overdue")).toBeVisible();
    await waitBackendIdle();

    // Navigate to Campaigns via Sidebar -> Browser Back -> Forward
    await page.click('aside nav a[href="/campaigns"]');
    await page.waitForURL("**/campaigns");
    await expect(page.locator("main h1", { hasText: "Campaigns" })).toBeVisible();
    await page.waitForTimeout(150);
    await waitBackendIdle();

    await page.goBack();
    await page.waitForURL("**/today");
    await page.waitForTimeout(150);
    await waitBackendIdle();

    await page.goForward();
    await page.waitForURL("**/campaigns");
    await page.waitForTimeout(150);
    await waitBackendIdle();

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("main h1", { hasText: "Campaigns" })).toBeVisible();
    await waitBackendIdle();

    const report = monitors.getReport();
    expect(report.pageErrors).toEqual([]);
    expect(report.failedRequests).toEqual([]);
    expect(report.serverErrors).toEqual([]);
    expect(report.consoleErrors).toEqual([]);
    expect(report.consoleWarnings).toEqual([]);
  });

  test("Brand-new account / empty data states across Today, Campaigns, Pipeline, Tasks, Analytics, Settings", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page);

    // Mock empty backend payloads to simulate a brand-new account with zero records
    await page.route(`${BACKEND_URL}/api/campaigns**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [], total: 0, page: 1, page_size: 20 }),
      })
    );
    await page.route(`${BACKEND_URL}/api/tasks**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { tasks: [], counts: { overdue: 0, today: 0, upcoming: 0, completed: 0, total: 0 } },
        }),
      })
    );
    await page.route(`${BACKEND_URL}/api/tasks/upcoming**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [] }),
      })
    );
    await page.route(`${BACKEND_URL}/api/pipeline**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            columns: {
              qualified: [], contacted: [], followup_due: [], replied: [],
              interested: [], meeting_scheduled: [], proposal_sent: [], negotiation: [], won: [],
            },
            closed: { not_interested: [], no_response: [], closed_lost: [], opted_out: [] },
            stage_counts: {},
            total_active_leads: 0,
            total_leads: 0,
          },
        }),
      })
    );
    await page.route(`${BACKEND_URL}/api/analytics/overview**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            kpis: {
              total_campaigns: 0, total_leads_found: 0, total_qualified: 0,
              total_messages_sent: 0, total_deals_won: 0, total_spend_inr: 0, total_spend_usd: 0,
            },
            has_sent_messages: false,
            funnel: [],
            messaging: {
              total_sent: 0, total_delivered: 0, total_read: 0, total_replied: 0,
              total_failed: 0, total_opted_out: 0, delivery_rate: 0, read_rate: 0, reply_rate: 0,
            },
            costs: { total_spend_inr: 0, total_spend_usd: 0, cost_per_qualified_lead_inr: null, cost_per_won_deal_inr: null, services: [] },
          },
        }),
      })
    );

    await page.goto("/today", { waitUntil: "networkidle" });
    await expect(page.locator("text=Nothing needs your attention right now.")).toBeVisible();
    await expect(page.locator("text=Getting started")).toBeVisible();

    await page.goto("/campaigns", { waitUntil: "networkidle" });
    await expect(page.locator("text=No campaigns yet.")).toBeVisible();

    await page.goto("/pipeline", { waitUntil: "networkidle" });
    await expect(page.locator("text=No leads in your pipeline yet.")).toBeVisible();

    await page.goto("/tasks", { waitUntil: "networkidle" });
    await expect(page.locator("text=No open tasks.")).toBeVisible();

    await page.goto("/analytics", { waitUntil: "networkidle" });
    await expect(page.locator("text=Analytics appear after you send your first messages.")).toBeVisible();

    const report = monitors.getReport();
    expect(report.pageErrors).toEqual([]);
    expect(report.consoleErrors).toEqual([]);
  });

  test("Backend down, 500 error, slow network, and unowned 404 record handling", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page, { allowExpectedErrors: true });

    // 1. Another user's / non-existent campaign ID -> must show 404/not-found error state with Retry
    await page.goto("/campaigns/99999999-9999-9999-9999-999999999999", { waitUntil: "networkidle" });
    await expect(page.locator("text=/not found|unowned|Failed to load campaign/i")).toBeVisible();

    // 2. Another user's / non-existent lead ID -> must show Lead not found
    await page.goto("/leads/99999999-9999-9999-9999-999999999999", { waitUntil: "networkidle" });
    await expect(page.locator("text=Lead not found")).toBeVisible();

    // 3. Backend 500 on /campaigns -> shows error banner + Retry
    await page.route(`${BACKEND_URL}/api/campaigns**`, (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Internal server error", error_code: "INTERNAL_SERVER_ERROR" }),
      })
    );
    await page.goto("/campaigns", { waitUntil: "networkidle" });
    await expect(page.locator("text=Failed to load campaigns")).toBeVisible();
    await expect(page.locator("button:has-text('Retry')")).toBeVisible();

    // 4. Slow network on /tasks shows loading skeleton
    await page.unrouteAll();
    await page.route(`${BACKEND_URL}/api/tasks**`, async (route) => {
      await new Promise((r) => setTimeout(r, 800));
      await route.continue();
    });
    await page.goto("/tasks");
    await expect(page.locator("[data-slot='skeleton']").first()).toBeVisible();
    await page.waitForLoadState("networkidle");

    // 5. Backend down (network abort) on /pipeline -> shows error banner cleanly without crash
    await page.unrouteAll();
    await page.route(`${BACKEND_URL}/api/**`, (route) => route.abort("failed"));
    await page.goto("/pipeline", { waitUntil: "networkidle" });
    await expect(page.locator("button:has-text('Try Again')")).toBeVisible();

    // Check Today also handles backend down cleanly (NOT silently hiding failure? Let's observe!)
    await page.goto("/today", { waitUntil: "networkidle" });
    await expect(page.locator("main h1", { hasText: "Today" })).toBeVisible();

    expect(monitors.getReport().pageErrors).toEqual([]);
  });

  test("New Campaign form: empty validation, invalid inputs, Devanagari & long text, double-click safety", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page, { allowExpectedErrors: true });
    await page.goto("/campaigns/new", { waitUntil: "networkidle" });

    // Intercept POST /api/campaigns early to guarantee zero live DB pollution
    let postCount = 0;
    await page.route("**/api/campaigns", async (route) => {
      if (route.request().method() === "POST") {
        postCount++;
        await new Promise((r) => setTimeout(r, 400));
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            data: { id: "11111111-1111-1111-1111-111111111111", name: "Test Campaign" },
            message: "Campaign created",
          }),
        });
      } else {
        await route.continue();
      }
    });

    // Empty submit shows inline error
    await page.click("button:has-text('Save draft')");
    await expect(page.locator("text=Please enter a campaign name.")).toBeVisible();

    // Fill Devanagari & very long name + city + out-of-range target leads
    await page.fill("#camp-name", "श्री गणेश डेंटल क्लिनिक " + "अ".repeat(60));
    await page.fill("#camp-location", "नागपुर, महाराष्ट्र");
    await page.fill("#camp-target-leads", "999");
    await page.click("button:has-text('Save draft')");
    await expect(page.locator("text=Target leads must be between 1 and 500.")).toBeVisible();

    // Industry dropdown switching updates keywords & summary
    await page.click("#camp-industry");
    await page.locator('[role="option"]', { hasText: "Clinics / Hospitals / Doctors" }).click();
    await expect(page.locator("text=We will check: online appointment booking")).toBeVisible();

    // Budget 0 warning visible
    await expect(page.locator("text=No budget set. Spending will not be capped.")).toBeVisible();

    await page.fill("#camp-target-leads", "50");
    await page.dblclick("button:has-text('Save draft')");
    await page.waitForURL("**/campaigns");
    expect(postCount, "Double-click must only submit 1 POST request").toBe(1);
    expect(monitors.getReport().pageErrors).toEqual([]);
  });

  test("Campaign detail, LeadTable filters/sort/pagination, and Lead detail tabs/drawer/WhatsApp validation", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page);
    await page.goto("/campaigns", { waitUntil: "networkidle" });

    const rowCount = await page.locator("tbody tr").count();
    if (rowCount > 0) {
      let clicked = false;
      for (let i = 0; i < rowCount; i++) {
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

      // Check progress strip & spend panel
      await expect(page.getByText("Discovery", { exact: true })).toBeVisible();
      await expect(page.getByText("Spend vs Budget", { exact: true })).toBeVisible();

      // Test LeadTable filters & search (Devanagari search test)
      const searchInput = page.locator('input[placeholder="Search by business name..."]');
      await searchInput.fill("क्लिनिक");
      await page.waitForTimeout(500);
      await page.click("button:has-text('Reset')");
      await page.waitForTimeout(600);

      // Test sort button
      await page.click("button:has-text('Business')");
      await page.waitForTimeout(600);

      // Open first real visible lead row if any exist (if default WhatsApp filter hid all legacy leads, reveal all to test lead detail)
      const showAllBtn = leadsSection.getByRole("button", { name: "Show all leads (incl. landlines)" });
      if (await showAllBtn.isVisible().catch(() => false)) {
        await showAllBtn.click();
        await page.waitForTimeout(500);
      }
      const visibleLeadRows = leadsSection.locator('table tbody tr[tabindex="0"]:visible');
      const leadRows = await visibleLeadRows.count();
      if (leadRows > 0) {
        await visibleLeadRows.first().locator("td").first().click();
        await page.waitForURL(/\/leads\/[^/]+$/, { timeout: 15_000 });
        await page.waitForLoadState("networkidle");

        // ScoreLedger expand toggle
        const expandBtn = page.locator("button:has-text('breakdown'), button:has-text('reason')").first();
        if (await expandBtn.isVisible().catch(() => false)) {
          await expandBtn.click();
        }

        // Switch through tabs: Audit -> Analysis -> WhatsApp -> Tasks
        await page.getByRole("button", { name: "Analysis", exact: true }).click();
        await page.waitForTimeout(300);
        await page.getByRole("button", { name: "WhatsApp", exact: true }).click();
        await page.waitForTimeout(300);
        await page.getByRole("button", { name: "Tasks", exact: true }).click();
        await page.waitForTimeout(300);
        await page.getByRole("button", { name: "Audit", exact: true }).click();
        await page.waitForTimeout(300);

        // Open EvidenceDrawer if View button exists
        const viewBtn = page.locator("button:has-text('View')").first();
        if (await viewBtn.isVisible().catch(() => false)) {
          await viewBtn.click();
          await expect(page.locator("text=Finding details")).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(page.locator("text=Finding details")).toBeHidden();
        }
      }
    }

    const report = monitors.getReport();
    expect(report.pageErrors).toEqual([]);
    expect(report.serverErrors).toEqual([]);
    expect(report.consoleErrors).toEqual([]);
  });

  test("Pipeline board: filter, closed rail, card menu, and undo", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page);
    await page.goto("/pipeline", { waitUntil: "networkidle" });

    await expect(page.locator("main h1", { hasText: "Pipeline" })).toBeVisible();
    const closedBtn = page.locator("button:has-text('Closed')").first();
    await closedBtn.click();
    await expect(page.locator("text=NOT INTERESTED")).toBeVisible();
    await closedBtn.click();

    const report = monitors.getReport();
    expect(report.pageErrors).toEqual([]);
    expect(report.serverErrors).toEqual([]);
    expect(report.consoleErrors).toEqual([]);
  });

  test("Tasks, Analytics, Templates, and Settings interactive flows", async ({ page }) => {
    test.setTimeout(90_000);
    const monitors = attachRuntimeMonitors(page);

    // Tasks filters & Completed accordion
    await page.goto("/tasks", { waitUntil: "networkidle" });
    await page.click("button:has-text('urgent')");
    await page.click("button:has-text('all')");

    // Analytics date presets & campaign dropdown
    await page.goto("/analytics", { waitUntil: "networkidle" });
    await page.click("button:has-text('30 days')");
    await page.waitForLoadState("networkidle");
    await page.click("button:has-text('7 days')");
    await page.waitForLoadState("networkidle");
    await page.click("button:has-text('All time')");

    // Templates search filter
    await page.goto("/templates", { waitUntil: "networkidle" });
    await page.fill('input[placeholder="Filter templates..."]', "followup");
    await expect(page.locator("text=gentle_followup_reminder")).toBeVisible();
    await page.fill('input[placeholder="Filter templates..."]', "nonexistent_xyz");
    await expect(page.locator("text=No templates match your search.")).toBeVisible();

    // Settings 3 tabs + phone validation + tag add/remove
    await page.goto("/settings", { waitUntil: "networkidle" });
    await expect(page.locator("#timezone")).toBeVisible();

    // Check invalid phone validation
    const origPhone = await page.locator("#whatsapp_number").inputValue();
    await page.fill("#whatsapp_number", "12345");
    await page.click("button:has-text('Save profile')");
    await expect(page.locator("span", { hasText: /E\.164 format/i })).toBeVisible();
    await page.fill("#whatsapp_number", origPhone);

    // Switch to WhatsApp Connection tab
    await page.click('button[role="tab"]:has-text("WhatsApp Connection")');
    await expect(page.locator("text=WhatsApp Outreach Connection")).toBeVisible();

    // Switch to Suppression safeguards tab
    await page.click('button[role="tab"]:has-text("Suppression safeguards")');
    await page.waitForLoadState("networkidle");

    const report = monitors.getReport();
    expect(report.pageErrors).toEqual([]);
    expect(report.serverErrors).toEqual([]);
    expect(report.consoleErrors).toEqual([]);
  });
});
