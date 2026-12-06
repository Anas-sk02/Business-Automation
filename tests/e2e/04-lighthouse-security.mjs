import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import lighthouse from "lighthouse";
import { chromium } from "playwright";

const FRONTEND_URL = process.env.E2E_BASE_URL || "http://localhost:3000";
const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../docs/qa");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function runLighthouse() {
  // Launch Chromium with remote debugging port for Lighthouse
  const browser = await chromium.launch({
    headless: true,
    args: ["--remote-debugging-port=9222", "--no-sandbox"],
  });

  const pages = [
    { name: "landing", url: `${FRONTEND_URL}/` },
    { name: "login", url: `${FRONTEND_URL}/login` },
    { name: "signup", url: `${FRONTEND_URL}/signup` },
  ];

  const results = [];
  for (const p of pages) {
    const runnerResult = await lighthouse(p.url, {
      port: 9222,
      output: "json",
      onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      formFactor: "desktop",
      screenEmulation: { mobile: false, width: 1440, height: 900, deviceScaleFactor: 1, disabled: false },
    });

    const cats = runnerResult.lhr.categories;
    const audits = runnerResult.lhr.audits;
    results.push({
      name: p.name,
      url: p.url,
      performance: Math.round((cats.performance?.score || 0) * 100),
      accessibility: Math.round((cats.accessibility?.score || 0) * 100),
      bestPractices: Math.round((cats["best-practices"]?.score || 0) * 100),
      seo: Math.round((cats.seo?.score || 0) * 100),
      lcp: audits["largest-contentful-paint"]?.displayValue,
      cls: audits["cumulative-layout-shift"]?.numericValue,
      totalByteWeight: audits["total-byte-weight"]?.displayValue,
      unusedJs: audits["unused-javascript"]?.displayValue || "N/A",
    });
  }

  await browser.close();
  fs.writeFileSync(path.join(OUT_DIR, "lighthouse-results.json"), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
}

runLighthouse().catch((err) => {
  console.error("Lighthouse run failed:", err);
  process.exit(1);
});
