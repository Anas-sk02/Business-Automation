import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const TEST_EMAIL = process.env.E2E_EMAIL || "mdanas12.2007@gmail.com";
export const TEST_PASSWORD = process.env.E2E_PASSWORD || "Anas1234";
export const BACKEND_URL = process.env.E2E_BACKEND_URL || "http://localhost:8000";
export const SCREENSHOTS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../docs/qa/screenshots"
);

export function ensureScreenshotsDir() {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

/**
 * Attaches strict listeners for console errors/warnings, uncaught page errors,
 * and unexpected failed HTTP/network requests.
 */
export function attachRuntimeMonitors(page, options = {}) {
  const { allowExpectedErrors = false } = options;
  const consoleErrors = [];
  const consoleWarnings = [];
  const pageErrors = [];
  const failedRequests = [];
  const serverErrors = [];

  page.on("console", (msg) => {
    const type = msg.type();
    const text = msg.text();
    if (type === "error") {
      if (!allowExpectedErrors) {
        consoleErrors.push(text);
      }
    } else if (type === "warning") {
      consoleWarnings.push(text);
    }
  });

  page.on("pageerror", (err) => {
    pageErrors.push(err.message || String(err));
  });

  page.on("requestfailed", (req) => {
    const errText = req.failure()?.errorText || "failed";
    if (
      !allowExpectedErrors &&
      !(req.url().includes("/api/events/stream") && errText === "net::ERR_ABORTED")
    ) {
      failedRequests.push(`${req.method()} ${req.url()} :: ${errText}`);
    }
  });

  page.on("response", (res) => {
    if (!allowExpectedErrors && res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.request().method()} ${res.url()}`);
    }
  });

  return {
    getReport: () => ({ consoleErrors, consoleWarnings, pageErrors, failedRequests, serverErrors }),
  };
}

/**
 * Signs in via the real /login UI and waits for navigation to /today.
 */
export async function signInAsTestUser(page) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.fill("#email", TEST_EMAIL);
  await page.fill("#password", TEST_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("**/today", { timeout: 20_000 });
  await page.waitForLoadState("networkidle");
}
