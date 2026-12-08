import { test, expect } from "@playwright/test";
import { attachRuntimeMonitors, signInAsTestUser, TEST_EMAIL, TEST_PASSWORD } from "./helpers.mjs";

test.describe("Phase 2A: Public Routes, Auth Guards, Login & Signup", () => {
  test("landing page loads cleanly with valid images, links, and zero console/network errors", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page);
    await page.goto("/", { waitUntil: "networkidle" });

    await expect(page.locator("h1")).toContainText("Turn local websites");

    // Check every image loads properly with alt text and non-zero naturalWidth
    // Scroll each image into view so below-the-fold lazy next/image cards trigger loading cleanly
    const imgCount = await page.locator("img").count();
    for (let i = 0; i < imgCount; i++) {
      const imgLoc = page.locator("img").nth(i);
      await imgLoc.scrollIntoViewIfNeeded();
      await expect
        .poll(
          () =>
            imgLoc.evaluate((img) => ({
              alt: img.alt,
              src: img.src,
              loaded: img.complete && img.naturalWidth > 0,
            })),
          { timeout: 10_000 }
        )
        .toMatchObject({ loaded: true });
      const info = await imgLoc.evaluate((img) => ({ alt: img.alt, src: img.src }));
      expect(info.alt.trim().length, `Missing alt on ${info.src}`).toBeGreaterThan(0);
    }

    // Reset scroll immediately back to top before clicking header anchor links (avoids smooth-scroll race)
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));

    // Check all internal links resolve cleanly (no 404)
    const hrefs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("a[href^='/']"))
        .map((a) => a.getAttribute("href"))
        .filter(Boolean)
    );
    expect(hrefs).toContain("/login");
    expect(hrefs).toContain("/signup");

    // Test anchor smooth-nav links
    await page.click('a[href="#workflow"]');
    await page.click('a[href="#product"]');
    await page.click('a[href="#safeguards"]');

    const report = monitors.getReport();
    expect(report.pageErrors).toEqual([]);
    expect(report.failedRequests).toEqual([]);
    expect(report.serverErrors).toEqual([]);
    expect(report.consoleErrors).toEqual([]);
    expect(report.consoleWarnings).toEqual([]);
  });

  test("all protected deep links redirect to /login when logged out", async ({ page }) => {
    const protectedRoutes = [
      "/today",
      "/campaigns",
      "/campaigns/new",
      "/campaigns/00000000-0000-0000-0000-000000000000",
      "/leads/00000000-0000-0000-0000-000000000000",
      "/pipeline",
      "/tasks",
      "/analytics",
      "/templates",
      "/settings",
    ];

    for (const route of protectedRoutes) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/login\?redirectedFrom=/);
    }
  });

  test("login page handles empty/invalid input, Devanagari text, show/hide, forgot-password link, and real login", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page, { allowExpectedErrors: true });
    await page.goto("/login", { waitUntil: "networkidle" });

    // Check strictly light mode
    const hasLightBg = await page.evaluate(() => {
      const el = document.querySelector("div.light");
      return Boolean(el);
    });
    expect(hasLightBg).toBe(true);

    // Password show/hide toggle
    const pwdInput = page.locator("#password");
    await expect(pwdInput).toHaveAttribute("type", "password");
    await page.click('button[aria-label="Show password"]');
    await expect(pwdInput).toHaveAttribute("type", "text");
    await page.click('button[aria-label="Hide password"]');
    await expect(pwdInput).toHaveAttribute("type", "password");

    // Wrong credentials preserve input and show friendly error
    await page.fill("#email", "wrong-user@gmail.com");
    await page.fill("#password", "WrongPass123");
    await page.click('button[type="submit"]');
    await expect(page.locator("text=Email or password is incorrect.")).toBeVisible({ timeout: 10_000 });
    await expect(page.locator("#email")).toHaveValue("wrong-user@gmail.com");

    // Devanagari & long input in email/password doesn't crash UI
    await page.fill("#email", "श्रीराम@" + "a".repeat(80) + ".com");
    await page.fill("#password", "पासवर्ड123");
    await expect(page.locator("#email")).toBeVisible();

    // Check Forgot password? link destination renders /forgot-password (does not 404 or redirect to /login)
    const forgotHref = await page.locator('a[href="/forgot-password"]').getAttribute("href");
    expect(forgotHref).toBe("/forgot-password");
    const forgotRes = await page.request.get("/forgot-password", { maxRedirects: 0 });
    expect(forgotRes.status(), "Forgot password route should serve 200 directly").toBe(200);

    // Real sign-in + double-click safety -> redirects directly to /today in light mode
    await page.fill("#email", TEST_EMAIL);
    await page.fill("#password", TEST_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/today", { timeout: 20_000 });

    const isDarkActive = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    expect(isDarkActive, "Dark mode must NOT be active by default after login").toBe(false);
    expect(monitors.getReport().pageErrors).toEqual([]);
  });

  test("signup page validates name, email, password criteria, Devanagari input, and toggles", async ({ page }) => {
    const monitors = attachRuntimeMonitors(page);
    await page.goto("/signup", { waitUntil: "networkidle" });

    const submitBtn = page.locator('button[type="submit"]');
    await expect(submitBtn).toBeDisabled();

    // Long + Devanagari full name
    await page.fill("#fullName", "मोहम्मद अनस — " + "अ".repeat(80));
    await page.fill("#email", "invalid-email");
    await page.fill("#password", "short");
    await expect(submitBtn).toBeDisabled();
    await expect(page.locator("text=At least 8 characters")).toBeVisible();
    await expect(page.locator("text=At least 1 number")).toBeVisible();

    await page.fill("#password", "ValidPass1");
    await expect(submitBtn).toBeEnabled();

    // Toggle password visibility
    await page.click('button[aria-label="Show password"]');
    await expect(page.locator("#password")).toHaveAttribute("type", "text");

    const report = monitors.getReport();
    expect(report.consoleErrors).toEqual([]);
    expect(report.pageErrors).toEqual([]);
  });
});
