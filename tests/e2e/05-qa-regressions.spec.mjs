import { test, expect } from "@playwright/test";
import { attachRuntimeMonitors, signInAsTestUser } from "./helpers.mjs";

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
});
