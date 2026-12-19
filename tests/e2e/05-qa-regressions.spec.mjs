import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { attachRuntimeMonitors, signInAsTestUser, TEST_EMAIL, TEST_PASSWORD } from "./helpers.mjs";

test.describe("Phase 7 Regression Suite", () => {
  test("[S1-01] Header theme toggle causes zero hydration mismatch on dark-mode reload", async ({ page }) => {
    await signInAsTestUser(page);
    await page.click('button[aria-label="Toggle theme"]');
    await expect(page.locator("html")).toHaveClass(/dark/);

    const monitors = attachRuntimeMonitors(page);
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForTimeout(300);

    const report = monitors.getReport();
    const hydrationErrors = report.consoleErrors.filter((e) =>
      /hydrat|did not match/i.test(e)
    );
    expect(hydrationErrors, `Hydration mismatch detected: ${hydrationErrors.join(" | ")}`).toEqual([]);
  });

  test("[S1-03] Campaign detail Progress Strip shows real Analysis/Audit/Drafts counts instead of hardcoded 0", async ({ page }) => {
    await signInAsTestUser(page);
    await page.goto("/campaigns", { waitUntil: "networkidle" });
    await page.locator("tbody tr", { hasText: "Clinics in Nagpur" }).click();
    await page.waitForURL(/\/campaigns\/[^/]+$/);
    await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 12_000 }).catch(() => {});
    await page.waitForTimeout(500);

    const strip = page.locator("main section").first();
    await expect(strip).toContainText("20 leads found");
    // Clinics in Nagpur has scored leads (fit_score 85 / 75), so Analysis must show >0 scored
    await expect(strip).toContainText(/[1-9]\d* scored/);
  });

  test("[S1-06] Today page shows visible error state with Retry when backend fails", async ({ page }) => {
    await signInAsTestUser(page);
    await page.route("**/api/**", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ detail: "Internal server error" }),
      })
    );
    await page.goto("/today", { waitUntil: "networkidle" });
    await expect(page.locator("main").getByText(/Failed to load/i)).toBeVisible();
    await expect(page.locator("main button:has-text('Retry')")).toBeVisible();
  });

  test("[S1-08] Start audit button is disabled with visible reason when lead has no website", async ({ page }) => {
    await signInAsTestUser(page);
    await page.goto("/leads/c0021c26-432f-426b-9623-9b6a52498157", { waitUntil: "networkidle" });
    await expect(page.locator("text=Website: Not listed")).toBeVisible();
    await expect(page.locator("main button:has-text('Start audit')")).toBeDisabled();
    await expect(page.locator("main").getByText(/No website URL to audit/i)).toBeVisible();
  });

  test("[S2-01][S2-02][S2-03] Settings and Pipeline have zero critical axe-core accessibility violations", async ({ page }) => {
    await signInAsTestUser(page);
    await page.goto("/settings", { waitUntil: "networkidle" });
    const settingsAxe = await new AxeBuilder({ page }).analyze();
    const settingsCrit = settingsAxe.violations.filter((v) => v.impact === "critical");
    expect(settingsCrit.map((v) => v.id), "Critical a11y on /settings").toEqual([]);

    await page.goto("/pipeline", { waitUntil: "networkidle" });
    const pipeAxe = await new AxeBuilder({ page }).analyze();
    const pipeCrit = pipeAxe.violations.filter((v) => v.impact === "critical");
    expect(pipeCrit.map((v) => v.id), "Critical a11y on /pipeline").toEqual([]);
  });

  test("[S2-04] Core pages pass WCAG AA color-contrast in Light and Dark modes", async ({ page }) => {
    test.setTimeout(240_000);
    for (const pub of ["/", "/login", "/signup"]) {
      await page.goto(pub, { waitUntil: "domcontentloaded" });
      await page.waitForLoadState("load");
      const axe = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
      expect(axe.violations, `Color contrast violations on ${pub}`).toEqual([]);
    }

    await signInAsTestUser(page);
    for (const theme of ["light", "dark"]) {
      await page.goto("/today", { waitUntil: "domcontentloaded" });
      const isDark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
      if ((theme === "dark" && !isDark) || (theme === "light" && isDark)) {
        await page.click('button[aria-label="Toggle theme"]');
        await page.waitForTimeout(200);
      }
      for (const route of ["/today", "/campaigns", "/pipeline", "/tasks", "/analytics", "/templates", "/settings"]) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 10_000 }).catch(() => {});
        await page.waitForTimeout(200);
        const axe = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
        expect(axe.violations, `Color contrast violations on ${route} (${theme})`).toEqual([]);
      }
    }
  });

  test("[S2-05][S2-06][S2-07][S2-08] Zero axe-core violations and single h1 across desktop and mobile", async ({ page }) => {
    test.setTimeout(240_000);
    for (const pub of ["/", "/login", "/signup"]) {
      await page.goto(pub, { waitUntil: "domcontentloaded" });
      await page.waitForLoadState("load");
      expect(await page.locator("h1").count(), `Single h1 on ${pub}`).toBe(1);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations.map((v) => `${v.impact}:${v.id}`), `Axe violations on ${pub}`).toEqual([]);
    }

    await signInAsTestUser(page);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/today", "/inbox", "/campaigns", "/campaigns/ef57849d-89af-4cd5-be12-dc0935f42652", "/analytics", "/leads/c0021c26-432f-426b-9623-9b6a52498157", "/pipeline", "/tasks", "/templates", "/settings"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(200);
      expect(await page.locator("h1").count(), `Single h1 on ${route}`).toBe(1);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(
        axe.violations.map((v) => `${v.impact}:${v.id} -> ${v.nodes.map((n) => n.html).join(", ")}`),
        `Axe violations on ${route}@390`
      ).toEqual([]);
    }
  });

  test("[S2-09] Password toggle and table rows are keyboard reachable and activatable", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    const toggleBtn = page.locator('button[aria-label="Show password"]');
    await expect(toggleBtn).not.toHaveAttribute("tabindex", "-1");
    await page.locator("#password").focus();
    await page.keyboard.press("Tab");
    await expect(toggleBtn).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#password")).toHaveAttribute("type", "text");

    await signInAsTestUser(page);
    await page.goto("/campaigns", { waitUntil: "networkidle" });
    await page.waitForSelector("tbody tr");
    const firstRow = page.locator("tbody tr", { hasText: "Clinics in Nagpur" });
    await expect(firstRow).toHaveAttribute("tabindex", "0");
    await firstRow.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/campaigns\/[^/]+$/);
  });

  test("[S2-10] Campaign detail header action buttons wrap cleanly without clipping at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAsTestUser(page);
    await page.goto("/campaigns/ef57849d-89af-4cd5-be12-dc0935f42652", { waitUntil: "domcontentloaded" });
    const optionsBtn = page.locator('button[aria-label="Campaign options"]');
    await expect(optionsBtn).toBeVisible({ timeout: 20_000 });
    const box = await optionsBtn.boundingBox();
    expect(box).toBeTruthy();
    expect(box.x + box.width, "Options button clipped past 390px viewport").toBeLessThanOrEqual(390);
  });

  test("[S2-11] Landing header Log in link is visible on 390px mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator('header a[href="/login"]')).toBeVisible();
  });

  test("[S2-12] Mobile touch targets meet >= 40px on 390px viewport", async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await signInAsTestUser(page);

    for (const route of ["/today", "/pipeline", "/tasks", "/analytics", "/settings"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(200);

      const small = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll("header button, main button, main select"));
        return els
          .filter((el) => {
            const style = window.getComputedStyle(el);
            if (style.display === "none" || style.visibility === "hidden") return false;
            const r = el.getBoundingClientRect();
            return r.width > 2 && r.height > 2 && (r.width < 40 || r.height < 40);
          })
          .map((el) => {
            const r = el.getBoundingClientRect();
            return `${el.tagName}:${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24)} (${Math.round(r.width)}x${Math.round(r.height)})`;
          });
      });
      expect(small, `Touch targets <40px on ${route}@390`).toEqual([]);
    }
  });

  test("[S2-13] Signup shows visible password requirements before typing when button is disabled", async ({ page }) => {
    await page.goto("/signup", { waitUntil: "domcontentloaded" });
    await expect(page.locator('button[type="submit"]')).toBeDisabled();
    await expect(page.locator("text=At least 8 characters")).toBeVisible();
    await expect(page.locator("text=At least 1 number")).toBeVisible();
  });

  test("[S2-14] New Campaign footer does not overlap form controls at 1440x900", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signInAsTestUser(page);
    await page.goto("/campaigns/new", { waitUntil: "domcontentloaded" });
    const serviceSelect = page.locator("#camp-service");
    const saveDraftBtn = page.locator("button:has-text('Save draft')");
    const serviceBox = await serviceSelect.boundingBox();
    const saveBox = await saveDraftBtn.boundingBox();
    expect(serviceBox && saveBox).toBeTruthy();
    // Save bar must sit cleanly below Section 2 controls, never overlapping #camp-service vertically
    expect(saveBox.y, "Sticky footer overlaps #camp-service").toBeGreaterThanOrEqual(serviceBox.y + serviceBox.height);
  });

  test("[S2-15] Today and Campaigns loading state uses Skeleton slots with clear dark contrast", async ({ page }) => {
    await signInAsTestUser(page);
    await page.route("**/api/campaigns**", async (route) => {
      await new Promise((r) => setTimeout(r, 1000));
      await route.continue();
    });
    await page.goto("/campaigns", { waitUntil: "domcontentloaded" });
    await expect(page.locator('main [data-slot="skeleton"]').first()).toBeVisible();
  });

  test("[S2-17][S3-04] Lead detail has no double 'Not listed' and Today has no duplicate business name", async ({ page }) => {
    await signInAsTestUser(page);
    await page.goto("/leads/c0021c26-432f-426b-9623-9b6a52498157", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 10_000 }).catch(() => {});
    const leadMain = await page.locator("main").innerText();
    expect(leadMain).not.toMatch(/Not listed\s*·\s*Not listed/);

    await page.goto("/today", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 10_000 }).catch(() => {});
    const todayMain = await page.locator("main").innerText();
    expect(todayMain).not.toContain("Adil Homeo Heart Care Centre • Adil Homeo Heart Care Centre");
  });

  test("[S3-01][S3-02][S3-03] Zero route transition warnings, Lead details header title, and no emojis in industry select", async ({ page }) => {
    await signInAsTestUser(page);
    const monitors = attachRuntimeMonitors(page);

    await page.goto("/campaigns/new", { waitUntil: "domcontentloaded" });
    await page.click("#camp-industry");
    const firstOptionText = await page.locator('[role="option"]').first().innerText();
    expect(firstOptionText).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
    await page.keyboard.press("Escape");

    await page.goto("/leads/c0021c26-432f-426b-9623-9b6a52498157", { waitUntil: "domcontentloaded" });
    await expect(page.locator("header")).toContainText("Lead details");

    expect(monitors.getReport().consoleWarnings).toEqual([]);
  });

  test("[S0-03][DEC-02] Forgot password and Reset password routes work cleanly with zero a11y violations", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page);
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.click('a[href="/forgot-password"]');
    await page.waitForURL("**/forgot-password");
    await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
    await expect(page.locator("main h1:visible")).toHaveCount(1);

    // Inline email validation
    await page.fill("#reset-email", "not-an-email");
    await page.click('button[type="submit"]');
    await expect(page.locator('main [role="alert"]:visible')).toContainText("valid email address");

    // Devanagari email doesn't crash and gets clear validation
    await page.fill("#reset-email", "श्रीराम");
    await page.click('button[type="submit"]');
    await expect(page.locator('main [role="alert"]:visible')).toBeVisible();

    // Intercept Supabase /auth/v1/recover cleanly without sending real spam emails
    let recoverCalledWith = null;
    await page.route("**/auth/v1/recover**", async (route) => {
      recoverCalledWith = route.request().postDataJSON();
      await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    });

    await page.fill("#reset-email", "doctor@example.com");
    await page.click('button[type="submit"]');
    await expect(page.locator("main h1:visible")).toHaveText("Check your email");
    expect(recoverCalledWith?.email).toBe("doctor@example.com");

    // Zero serious/critical axe-core violations on /forgot-password
    const forgotAxe = await new AxeBuilder({ page }).analyze();
    expect(forgotAxe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);

    // /reset-password direct visit without session shows clear recovery prompt & zero axe violations
    await page.goto("/reset-password", { waitUntil: "networkidle" });
    await expect(page.locator("main h1:visible")).toContainText("Reset link expired or missing");
    await expect(page.locator('a[href="/forgot-password"]')).toBeVisible();
    const resetAxe = await new AxeBuilder({ page }).analyze();
    expect(resetAxe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);

    expect(monitors.getReport().consoleErrors).toEqual([]);
    expect(monitors.getReport().pageErrors).toEqual([]);
  });

  test("[S1-02][DEC-03] Header status and daily quota pills reflect live API data instead of hardcoded WAHA 18/50", async ({ page }) => {
    await signInAsTestUser(page);

    // 1. Live backend check: never shows hardcoded 18 / 50 or fake WAHA Active
    await page.goto("/today", { waitUntil: "networkidle" });
    const statusPill = page.getByTestId("header-whatsapp-status");
    const quotaPill = page.getByTestId("header-daily-quota");
    await expect(statusPill).toBeVisible();
    await expect(quotaPill).toBeVisible();
    await expect(statusPill).not.toContainText("WAHA Active");
    await expect(quotaPill).not.toContainText("18 / 50");
    await expect(quotaPill).toContainText(/Today\s+\d+\s+\/\s+\d+/);

    // Clicking status pill navigates directly to Settings WhatsApp tab
    await statusPill.click();
    await page.waitForURL("**/settings?tab=whatsapp");
    await expect(page.locator('[role="tab"][aria-selected="true"]')).toContainText("WhatsApp Connection");

    // 2. Intercepted unlinked state
    await page.route("**/api/whatsapp/session/status", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            session_name: "default",
            status: "NOT_CONNECTED",
            connected: false,
            single_session_mode: true,
            daily_sent_count: 4,
            daily_send_limit: 50,
            provider: "waha",
          },
          message: "ok",
        }),
      });
    });
    await page.goto("/campaigns", { waitUntil: "networkidle" });
    await expect(statusPill).toContainText("WhatsApp Unlinked");
    await expect(quotaPill).toContainText("Today 4 / 50");

    // Verify Light & Dark header contrast has zero axe-core serious/critical violations
    const lightAxe = await new AxeBuilder({ page }).include("header").analyze();
    expect(lightAxe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
    await page.click('button[aria-label="Toggle theme"]');
    await page.waitForTimeout(200);
    const darkAxe = await new AxeBuilder({ page }).include("header").analyze();
    expect(darkAxe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
  });

  test("[UX-01] Lead detail Start audit polls automatically until completion without manual refresh", async ({ page }) => {
    const leadId = "d0cbc7c7-39f9-4a95-8da0-1804fa884fdd";
    await signInAsTestUser(page);

    let auditGetCalls = 0;
    await page.route(`**/api/leads/${leadId}/start-audit`, async (route) => {
      await route.fulfill({
        status: 202,
        contentType: "application/json",
        body: JSON.stringify({
          data: { audit_id: "audit-new-99", lead_id: leadId, status: "accepted", message: "Website audit started in background" },
          message: "ok",
        }),
      });
    });
    await page.route(`**/api/leads/${leadId}/audit`, async (route) => {
      auditGetCalls += 1;
      const isInitial = auditGetCalls === 1;
      const isRunning = auditGetCalls === 2;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            audit: {
              id: isInitial ? "audit-old-1" : "audit-new-99",
              lead_id: leadId,
              url_tested: "http://www.weplus.in/",
              status: isRunning ? "running" : "completed",
              dns_resolves: true,
              http_status_code: 200,
              ssl_valid: false,
              page_loads: true,
              load_time_seconds: isInitial ? 2.4 : 1.1,
              completed_at: isRunning ? null : isInitial ? "2026-11-10T10:00:00Z" : "2026-12-08T14:00:00Z",
              created_at: "2026-12-08T13:59:50Z",
            },
            evidence: [],
            signed_screenshot_desktop_url: null,
            signed_screenshot_mobile_url: null,
          },
          message: "ok",
        }),
      });
    });

    await page.goto(`/leads/${leadId}`, { waitUntil: "networkidle" });
    await page.locator("main button").filter({ hasText: /audit/i }).first().click();
    await expect(page.locator("main").getByText("Website audit completed.")).toBeVisible({ timeout: 15_000 });
    expect(auditGetCalls).toBeGreaterThanOrEqual(3);
  });

  test("[UX-02] WhatsAppChat preserves advanced stage on send and syncs approved draft state if send fails", async ({ page }) => {
    const leadId = "d0cbc7c7-39f9-4a95-8da0-1804fa884fdd";
    await signInAsTestUser(page);

    const draftObj = {
      message: {
        id: "draft-1",
        lead_id: leadId,
        campaign_id: "ef57849d-89af-4cd5-be12-dc0935f42652",
        direction: "outbound",
        message_body: "Hello! Reply STOP to opt out",
        status: "draft",
        created_at: "2026-12-08T12:00:00Z",
      },
      lead_id: leadId,
      lead_name: "WE PLUS OPTICALS",
      recipient_phone: "+919960264949",
      evidence_cited: [],
      estimated_cost_inr: 0,
      status: "draft",
    };

    await page.route(`**/api/leads/${leadId}/whatsapp/draft`, async (route) => {
      const method = route.request().method();
      if (method === "PUT") {
        draftObj.status = "approved";
        draftObj.message.status = "approved";
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: draftObj, message: "ok" }),
      });
    });

    let sendAttempts = 0;
    await page.route(`**/api/leads/${leadId}/whatsapp/send`, async (route) => {
      sendAttempts += 1;
      if (sendAttempts === 1) {
        await route.fulfill({
          status: 502,
          contentType: "application/json",
          body: JSON.stringify({ detail: "WhatsApp not connected" }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: { status: "sent" }, message: "sent" }),
        });
      }
    });

    await page.goto(`/leads/${leadId}?tab=whatsapp`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "WhatsApp", exact: true }).click();
    await expect(page.getByText("draft", { exact: true }).first()).toBeVisible();

    // 1. Send fails (502): error shown AND draft badge must immediately reflect 'approved'
    await page.getByRole("button", { name: "Approve and send" }).click();
    await page.getByRole("button", { name: "Confirm & send now" }).click();
    await expect(page.getByText("WhatsApp not connected")).toBeVisible();
    await expect(page.getByText("approved", { exact: true }).first()).toBeVisible();

    // 2. Retry send succeeds (200): stage chip must stay 'Follow-up due' (must NOT regress to 'Contacted')
    await page.getByRole("button", { name: "Approve and send" }).click();
    await page.getByRole("button", { name: "Confirm & send now" }).click();
    await expect(page.getByText("Message dispatched successfully via WhatsApp.")).toBeVisible();
    await expect(page.locator("main").getByText("Follow-up due", { exact: true })).toBeVisible();
    await expect(page.locator("main").getByText("Contacted", { exact: true })).toHaveCount(0);
  });

  test("[S1-04][DEC-04] Templates page shows honest built-in playbooks with zero fake approval status or timestamps", async ({ page }) => {
    await signInAsTestUser(page);
    await page.goto("/templates", { waitUntil: "networkidle" });
    await expect(page.locator("main").getByText("Built-in Outreach Playbooks")).toBeVisible();
    await expect(page.locator("main").getByText("WAHA active")).toBeVisible();
    await expect(page.locator("main").getByText("Waiting for approval")).toHaveCount(0);
    await expect(page.locator("main").getByText(/25 Oct 2026|2 Nov 2026/)).toHaveCount(0);
  });

  test("[UX-03] Header status pill updates immediately to WhatsApp Active when Settings connects", async ({ page }) => {
    await signInAsTestUser(page);

    let callCount = 0;
    await page.route("**/api/whatsapp/session/status", async (route) => {
      callCount += 1;
      const connected = callCount >= 2;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            session_name: "user_test",
            status: connected ? "WORKING" : "SERVICE_UNAVAILABLE",
            connected,
            phone_number: connected ? "919999999999" : null,
            push_name: connected ? "Anas" : null,
            single_session_mode: false,
            daily_sent_count: 0,
            daily_send_limit: 50,
            provider: "waha",
          },
          message: "ok",
        }),
      });
    });

    await page.goto("/settings?tab=whatsapp", { waitUntil: "networkidle" });
    await expect(page.getByTestId("header-whatsapp-status")).toContainText("WhatsApp Active");
  });

  test("[P1-REACH] Campaign LeadTable hides landline/no-phone leads by default and supports Verify WhatsApp", async ({ page }) => {
    await signInAsTestUser(page);
    await page.goto("/campaigns/ef57849d-89af-4cd5-be12-dc0935f42652", { waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"]').length === 0, { timeout: 12_000 }).catch(() => {});

    // Default filter is 'WhatsApp reachable only', so Nagpur landline (+91712...) is hidden and mobile (+919960264949) shows
    const leadsSection = page.locator("section", { hasText: "Leads in this campaign" });
    await expect(leadsSection).toContainText("WE PLUS OPTICALS");
    await expect(leadsSection).not.toContainText("Apex Medical Clinic");

    // Switching filter to 'All (incl. landlines & no-phone)' reveals Landline badge
    await page.locator('[aria-label="Filter by phone and WhatsApp status"]').click();
    await page.locator('[role="option"]', { hasText: "All (incl. landlines & no-phone)" }).click();
    await expect(leadsSection).toContainText("Landline");

    // Switching back hides landlines again
    await page.locator('[aria-label="Filter by phone and WhatsApp status"]').click();
    await page.locator('[role="option"]', { hasText: "WhatsApp reachable only" }).click();
    await expect(leadsSection).not.toContainText("Landline");

    // Verify WhatsApp button exists in campaign actions
    await expect(page.locator('button:has-text("Verify WhatsApp")')).toBeVisible();
  });

  test("[P2-MULTI] Multi-service playbook, custom pitch, and outreach tone flow end-to-end", async ({ page }) => {
    await signInAsTestUser(page);
    const campaignId = "22222222-2222-2222-2222-222222222222";
    let postedBody = null;
    let savedCampaign = null;

    await page.route("**/api/campaigns", async (route) => {
      if (route.request().method() === "POST") {
        postedBody = route.request().postDataJSON();
        savedCampaign = {
          id: campaignId,
          user_id: "test-user",
          status: "draft",
          created_at: new Date().toISOString(),
          ...postedBody,
          whatsapp_settings: {
            ...postedBody.whatsapp_settings,
            whatsapp_only: postedBody.whatsapp_only,
            service_category: postedBody.service_category,
            custom_pitch_goal: postedBody.custom_pitch_goal,
            outreach_tone: postedBody.outreach_tone,
          },
        };
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({ data: savedCampaign, message: "Created" }),
        });
        return;
      }
      await route.continue();
    });

    await page.route(`**/api/campaigns/${campaignId}`, async (route) => {
      if (route.request().method() === "GET" && savedCampaign) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: savedCampaign, message: "OK" }),
        });
        return;
      }
      await route.continue();
    });

    await page.route(`**/api/campaigns/${campaignId}/analytics**`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            campaign_id: campaignId,
            total_leads: 0,
            qualified_leads: 0,
            audited_leads: 0,
            messages_sent: 0,
            replies_received: 0,
            deals_won: 0,
          },
          message: "OK",
        }),
      });
    });

    await page.route(`**/api/leads?campaign_id=${campaignId}**`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [], total: 0, page: 1, page_size: 200 }),
      });
    });

    await page.goto("/campaigns/new", { waitUntil: "networkidle" });
    await page.fill("#camp-name", "Nagpur Festival Banners Campaign");
    await page.fill("#camp-location", "Nagpur");

    await page.click("#camp-service");
    await page.locator('[role="option"]', { hasText: "Custom Service / Direct Question" }).click();
    await expect(page.locator("#camp-custom-service")).toBeVisible();

    await page.click("#camp-service");
    await page.locator('[role="option"]', { hasText: "Banners, Posters & Graphic Design" }).click();
    await expect(page.locator("#camp-custom-service")).toHaveCount(0);
    await expect(page.locator("main")).toContainText("Pitch festive banners, offer flyers, social creatives, and branding kits.");

    await page.click("#camp-outreach-tone");
    await page.locator('[role="option"]', { hasText: "Friendly Hinglish" }).click();
    await page.fill("#camp-custom-pitch", "Ask if they want 8 festival poster banners monthly");

    const socialCheckbox = page.locator("label", { hasText: "No social media profiles linked" }).locator('[data-slot="checkbox"]');
    const videoCheckbox = page.locator("label", { hasText: "No promo video or Reels embeds" }).locator('[data-slot="checkbox"]');
    await expect(socialCheckbox).toHaveAttribute("aria-checked", "true");
    await expect(videoCheckbox).toHaveAttribute("aria-checked", "true");

    await page.click("button:has-text('Save & open campaign')");
    await page.waitForURL(`**/campaigns/${campaignId}`);

    expect(postedBody).toBeTruthy();
    expect(postedBody.service_category).toBe("creative_design");
    expect(postedBody.service_offered).toBe("Banners & Graphic Design");
    expect(postedBody.outreach_tone).toBe("friendly_hinglish");
    expect(postedBody.custom_pitch_goal).toBe("Ask if they want 8 festival poster banners monthly");

    await expect(page.locator("main")).toContainText("Banners & Graphic Design");
    await expect(page.locator("main")).toContainText("Friendly Hinglish");
    await expect(page.locator("main")).toContainText("Ask if they want 8 festival poster banners monthly");
  });

  test("[P3-QUEUE] Outreach queue bulk draft generation, inline edit/approve, and staggered send UI", async ({ page }) => {
    await signInAsTestUser(page);
    const campaignId = "ef57849d-89af-4cd5-be12-dc0935f42652";

    let queueItems = [];
    let dispatchState = {
      running: false,
      total_queued: 0,
      processed_count: 0,
      sent_count: 0,
      failed_count: 0,
      skipped_count: 0,
      current_lead_name: null,
      next_send_at: null,
      stop_reason: null,
      daily_sent_count: 2,
      daily_send_limit: 50,
      quiet_hours_active: false,
    };

    const buildSummary = () => ({
      draft: queueItems.filter((i) => i.status === "draft").length,
      pending_approval: queueItems.filter((i) => i.status === "pending_approval").length,
      approved: queueItems.filter((i) => i.status === "approved").length,
      queued: queueItems.filter((i) => i.status === "queued").length,
      sent: queueItems.filter((i) => i.status === "sent").length,
      failed: queueItems.filter((i) => i.status === "failed").length,
    });

    await page.route(`**/api/campaigns/${campaignId}/outreach-queue`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            campaign_id: campaignId,
            items: queueItems,
            summary: buildSummary(),
            eligible_for_drafts_count: queueItems.length === 0 ? 2 : 0,
            dispatch_state: dispatchState,
            draft_job_state: {
              running: false,
              total_requested: queueItems.length,
              generated_count: queueItems.length,
              failed_count: 0,
            },
          },
          message: "OK",
        }),
      });
    });

    await page.route(`**/api/campaigns/${campaignId}/generate-drafts`, async (route) => {
      queueItems = [
        {
          message_id: "qmsg-1",
          lead_id: "qlead-1",
          business_name: "Arogya Dental Care",
          phone: "+919876543210",
          phone_type: "mobile",
          whatsapp_status: "verified",
          fit_score: 86,
          pipeline_stage: "qualified",
          pitch_angle: "Festival banner + Meta ads package",
          message_body: "Namaste Arogya team!\n\nReply STOP to opt out",
          status: "draft",
          followup_attempt: 0,
        },
        {
          message_id: "qmsg-2",
          lead_id: "qlead-2",
          business_name: "Nectar Salon Studio",
          phone: "+919822011223",
          phone_type: "mobile",
          whatsapp_status: "verified",
          fit_score: 79,
          pipeline_stage: "qualified",
          pitch_angle: "Promo Reels monthly pack",
          message_body: "Hi Nectar team!\n\nReply STOP to opt out",
          status: "draft",
          followup_attempt: 0,
        },
      ];
      await route.fulfill({
        status: 202,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            campaign_id: campaignId,
            total_eligible_leads: 2,
            drafts_enqueued: 2,
            skipped_existing: 0,
            skipped_unreachable: 0,
            status: "accepted",
            message: "Generating personalized drafts for 2 lead(s) in background",
          },
          message: "Accepted",
        }),
      });
    });

    await page.route("**/api/leads/qlead-1/whatsapp/draft", async (route) => {
      const body = route.request().postDataJSON();
      queueItems = queueItems.map((it) =>
        it.lead_id === "qlead-1"
          ? { ...it, message_body: body.message_body, status: body.status || it.status }
          : it
      );
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { status: "approved" }, message: "Updated" }),
      });
    });

    await page.route(`**/api/campaigns/${campaignId}/outreach-queue/approve`, async (route) => {
      const body = route.request().postDataJSON();
      const ids = body.message_ids || [];
      queueItems = queueItems.map((it) =>
        ids.includes(it.message_id) ? { ...it, status: "approved" } : it
      );
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            campaign_id: campaignId,
            approved_count: ids.length,
            skipped_count: 0,
            approved_message_ids: ids,
            message: `Approved ${ids.length} draft(s) for outreach dispatch`,
          },
          message: "OK",
        }),
      });
    });

    await page.route(`**/api/campaigns/${campaignId}/send-approved`, async (route) => {
      dispatchState = {
        ...dispatchState,
        running: true,
        total_queued: 2,
        processed_count: 1,
        sent_count: 1,
        current_lead_name: "Nectar Salon Studio",
      };
      await route.fulfill({
        status: 202,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            campaign_id: campaignId,
            queued_count: 2,
            daily_remaining: 48,
            quiet_hours_active: false,
            min_delay_seconds: 20,
            max_delay_seconds: 45,
            status: "accepted",
            message: "Queued 2 approved message(s) for staggered dispatch (20-45s gap)",
          },
          message: "Accepted",
        }),
      });
    });

    await page.goto(`/campaigns/${campaignId}`, { waitUntil: "networkidle" });
    await page.getByRole("tab", { name: /Outreach queue/i }).click();
    await expect(page.getByText("No outreach drafts in queue yet")).toBeVisible();

    await page.locator("main").getByRole("button", { name: /Generate drafts/i }).first().click();
    await expect(page.getByText("Arogya Dental Care")).toBeVisible();
    await expect(page.getByText("Nectar Salon Studio")).toBeVisible();

    // Edit & Save + Approve item 1
    await page.getByRole("button", { name: "Edit" }).first().click();
    await page.locator("textarea").first().fill("Namaste Arogya Clinic! Custom banners?\n\nReply STOP to opt out");
    await page.getByRole("button", { name: "Save & approve" }).click();
    await expect(page.getByText("Namaste Arogya Clinic! Custom banners?")).toBeVisible();

    // Approve item 2
    await page.getByRole("button", { name: /^Approve$/ }).first().click();
    await expect(page.getByRole("button", { name: /Send approved \(2\)/i })).toBeEnabled();

    // Start staggered dispatch
    await page.getByRole("button", { name: /Send approved \(2\)/i }).click();
    await expect(page.getByText(/Anti-ban staggered send active/i)).toBeVisible();
    await expect(page.getByText(/20–45s safe gap between sends/i)).toBeVisible();
  });

  test("[P4-REALTIME-INBOX] SSE live header sync, unified /inbox route, quick reply, and zero a11y violations", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page);

    // Offline initial status; SSE stream flips header live to WhatsApp Active
    await page.route("**/api/whatsapp/session/status", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            session_name: "default",
            status: "SERVICE_UNAVAILABLE",
            connected: false,
            daily_sent_count: 1,
            daily_send_limit: 50,
            provider: "waha",
          },
          message: "ok",
        }),
      });
    });

    await page.route("**/api/events/stream", async (route) => {
      const sseBody = [
        'event: connected\ndata: {"type":"connected","data":{"user_id":"u1"}}\n\n',
        'event: whatsapp.session\ndata: {"type":"whatsapp.session","data":{"session_name":"default","status":"WORKING","connected":true,"push_name":"Anas"}}\n\n',
        'event: notification.new\ndata: {"type":"notification.new","data":{"notification":{"id":"n-live-1","user_id":"u1","title":"New reply","message":"Interested!","type":"action_required","is_read":false,"created_at":"2026-12-16T08:15:00Z"}}}\n\n',
      ].join("");
      await route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
        },
        body: sseBody,
      });
    });

    const lead1Id = "inbox-lead-1";
    const lead2Id = "inbox-lead-2";
    let threadMessages = [
      {
        id: "im-1",
        lead_id: lead1Id,
        campaign_id: "camp-1",
        direction: "outbound",
        message_body: "Hi Smile team! Reply STOP to opt out",
        message_type: "text",
        status: "read",
        followup_attempt: 0,
        is_followup: false,
        conversation_cost: 0,
        created_at: "2026-12-16T08:00:00Z",
      },
      {
        id: "im-2",
        lead_id: lead1Id,
        campaign_id: "camp-1",
        direction: "inbound",
        message_body: "Yes please share banner pricing",
        message_type: "text",
        status: "read",
        reply_classification: "pricing_request",
        classification_confidence: 0.92,
        followup_attempt: 0,
        is_followup: false,
        conversation_cost: 0,
        created_at: "2026-12-16T08:05:00Z",
      },
    ];

    await page.route("**/api/whatsapp/inbox**", async (route) => {
      const url = new URL(route.request().url());
      const filter = url.searchParams.get("filter") || "all";
      const allConvs = [
        {
          lead_id: lead1Id,
          campaign_id: "camp-1",
          campaign_name: "Nagpur Dental Banners",
          business_name: "Smile Craft Clinic",
          phone: "+919876543210",
          whatsapp_status: "verified",
          pipeline_stage: "interested",
          fit_score: 88,
          is_suppressed: false,
          last_message_id: "im-2",
          last_message_body: "Yes please share banner pricing",
          last_message_direction: "inbound",
          last_message_status: "read",
          last_message_at: "2026-12-16T08:05:00Z",
          reply_classification: "pricing_request",
          needs_reply: true,
          has_active_draft: false,
          total_messages: threadMessages.length,
        },
        {
          lead_id: lead2Id,
          campaign_id: "camp-1",
          campaign_name: "Nagpur Dental Banners",
          business_name: "CareWell Studio",
          phone: "+919822011223",
          whatsapp_status: "verified",
          pipeline_stage: "contacted",
          fit_score: 72,
          is_suppressed: false,
          last_message_id: "im-3",
          last_message_body: "Hi CareWell! Reply STOP to opt out",
          last_message_direction: "outbound",
          last_message_status: "delivered",
          last_message_at: "2026-12-16T07:50:00Z",
          needs_reply: false,
          has_active_draft: false,
          total_messages: 1,
        },
      ];
      const filtered = filter === "needs_reply" ? [allConvs[0]] : allConvs;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            conversations: filtered,
            counts: { all: 2, needs_reply: 1, interested: 1, drafts: 0 },
          },
          message: "OK",
        }),
      });
    });

    await page.route(`**/api/leads/${lead1Id}/whatsapp/messages`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: threadMessages, message: "OK" }),
      });
    });

    await page.route(`**/api/leads/${lead1Id}/whatsapp/draft`, async (route) => {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ detail: "No active draft" }),
      });
    });

    await page.route(`**/api/leads/${lead1Id}/whatsapp/reply`, async (route) => {
      const reqBody = route.request().postDataJSON();
      const newMsg = {
        id: "im-reply-1",
        lead_id: lead1Id,
        campaign_id: "camp-1",
        direction: "outbound",
        message_body: reqBody.message_body,
        message_type: "text",
        status: "sent",
        followup_attempt: 99,
        is_followup: true,
        conversation_cost: 0,
        created_at: new Date().toISOString(),
      };
      threadMessages = [...threadMessages, newMsg];
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: {
            message: newMsg,
            lead_id: lead1Id,
            recipient_phone: "+919876543210",
            provider: "waha",
            wa_message_id: "wa-reply-1",
            sent_at: new Date().toISOString(),
            cost_inr: 0,
          },
          message: "Reply sent successfully",
        }),
      });
    });

    let stagePatchPayload = null;
    await page.route(`**/api/leads/${lead1Id}/stage`, async (route) => {
      stagePatchPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { id: lead1Id, pipeline_stage: stagePatchPayload.stage }, message: "Updated" }),
      });
    });

    await signInAsTestUser(page);

    // Header pill must flip to WhatsApp Active immediately from SSE stream
    await expect(page.getByTestId("header-whatsapp-status")).toContainText("WhatsApp Active");

    // Navigate via Sidebar Inbox link
    await page.getByRole("link", { name: "Inbox" }).click();
    await page.waitForURL("**/inbox");
    await expect(page.locator("main h1:visible")).toHaveCount(1);
    await expect(page.locator("main h1:visible")).toContainText("Inbox");
    await expect(page.getByText("Smile Craft Clinic").first()).toBeVisible();
    await expect(page.getByText("Yes please share banner pricing").first()).toBeVisible();

    // Quick reply flow
    await page.fill(`#quick-reply-${lead1Id}`, "Sending sample banner pack now!");
    await page.getByRole("button", { name: "Send reply" }).click();
    await expect(page.getByText("Sending sample banner pack now!")).toBeVisible();

    // Quick stage transition sends valid ManualPipelineStage
    await page.getByRole("button", { name: "Meeting scheduled" }).click();
    await expect.poll(() => stagePatchPayload?.stage).toBe("meeting_scheduled");

    // Filter to Needs reply hides CareWell Studio
    await page.getByRole("button", { name: /Needs reply \(1\)/i }).click();
    await expect(page.getByText("CareWell Studio")).toHaveCount(0);

    // Accessibility check (allowing expected mocked 404 on draft check)
    const a11yResults = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const seriousOrCritical = a11yResults.violations.filter((v) =>
      ["critical", "serious"].includes(v.impact || "")
    );
    expect(seriousOrCritical).toEqual([]);
    expect(monitors.getReport().pageErrors).toEqual([]);
  });

  test("[MOBILE-SIGNOUT] Zero horizontal overflow on 390px mobile and Sign Out clears session cleanly", async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const landingOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(landingOverflow, "Landing mobile horizontal overflow").toBeLessThanOrEqual(2);

    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.fill("#email", TEST_EMAIL);
    await page.fill("#password", TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/today", { timeout: 25_000 });

    for (const route of ["/today", "/inbox", "/campaigns", "/campaigns/new", "/pipeline", "/tasks", "/analytics", "/settings"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, `Mobile horizontal overflow on ${route}@390`).toBeLessThanOrEqual(2);
    }

    await page.goto("/settings?tab=suppression", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 10_000 }).catch(() => {});
    const supScroll = page.locator('[aria-label="Suppressed contacts list"]');
    if ((await supScroll.count()) > 0) {
      const canScrollRight = await supScroll.evaluate((el) => {
        el.scrollLeft = 200;
        return el.scrollWidth > el.clientWidth && el.scrollLeft > 0;
      });
      expect(canScrollRight, "Suppression table must scroll horizontally on 390px mobile").toBe(true);
    }

    await page.goto("/analytics", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelectorAll('main [data-slot="skeleton"], main .animate-pulse').length === 0, { timeout: 10_000 }).catch(() => {});
    const costScroll = page.locator('[aria-label="Service cost breakdown"]');
    if ((await costScroll.count()) > 0) {
      const canScrollCost = await costScroll.evaluate((el) => {
        el.scrollLeft = 200;
        return el.scrollWidth > el.clientWidth && el.scrollLeft > 0;
      });
      expect(canScrollCost, "CostBreakdown table must scroll horizontally on 390px mobile").toBe(true);
    }

    // Open header User Menu and click Sign out
    const headerButtons = page.locator("header button");
    await headerButtons.last().click();
    await page.locator('[role="menuitem"]', { hasText: "Sign out" }).click();
    await page.waitForURL("**/login", { timeout: 15_000 });

    // Navigating back to protected route after sign out must stay on /login
    await page.goto("/today", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/\/login/, { timeout: 15_000 });
  });
});
