import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FRONTEND_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("QA Audit Regression Tests", () => {
  it("[S0-02] auth callback defaults to /today instead of /", () => {
    const routeSrc = fs.readFileSync(
      path.join(FRONTEND_DIR, "app/auth/callback/route.ts"),
      "utf8"
    );
    assert.match(
      routeSrc,
      /const\s+rawNext\s*=\s*requestUrl\.searchParams\.get\("next"\)\s*\?\?\s*"\/today"/,
      "Expected auth callback rawNext default to be '/today'"
    );
    assert.match(
      routeSrc,
      /const\s+next\s*=\s*isSafeRelative\s*\?\s*rawNext\s*:\s*"\/today"/,
      "Expected unsafe next fallback to be '/today'"
    );
  });

  it("[S2-16] Audit and WhatsApp components use en-IN / Asia/Kolkata instead of en-US or []", () => {
    const files = [
      "components/audit/EvidenceDrawer.tsx",
      "components/audit/FindingsList.tsx",
      "components/audit/ScreenshotViewer.tsx",
      "components/whatsapp/WhatsAppChat.tsx",
    ];
    for (const f of files) {
      const src = fs.readFileSync(path.join(FRONTEND_DIR, f), "utf8");
      assert.doesNotMatch(src, /toLocale(?:Date|Time)?String\(\s*["']en-US["']/, `${f} must not use en-US`);
      assert.doesNotMatch(src, /toLocale(?:Date|Time)?String\(\s*\[\s*\]/, `${f} must not use browser default [] locale`);
      assert.match(src, /en-IN/, `${f} must use en-IN`);
    }
  });

  it("[S2-18] External target=_blank anchors consistently use rel=\"noopener noreferrer\"", () => {
    const files = [
      "app/(dashboard)/leads/[id]/page.tsx",
      "components/audit/AuditReport.tsx",
      "components/audit/EvidenceDrawer.tsx",
      "components/lead/LeadTable.tsx",
    ];
    for (const f of files) {
      const src = fs.readFileSync(path.join(FRONTEND_DIR, f), "utf8");
      assert.doesNotMatch(src, /rel=["']noreferrer noopener["']/, `${f} should use rel="noopener noreferrer"`);
    }
  });

  it("[S3-06] Dashboard components avoid decorative uppercase and backdrop-blur", () => {
    const dashboardRoots = [
      path.join(FRONTEND_DIR, "components"),
      path.join(FRONTEND_DIR, "app/(dashboard)"),
    ];
    const collectTsx = (dir) => {
      const out = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...collectTsx(full));
        else if (entry.name.endsWith(".tsx")) out.push(full);
      }
      return out;
    };
    const files = dashboardRoots.flatMap(collectTsx);
    for (const f of files) {
      const src = fs.readFileSync(f, "utf8");
      assert.doesNotMatch(src, /\buppercase\b/, `${path.relative(FRONTEND_DIR, f)} must not use uppercase`);
      assert.doesNotMatch(src, /\bbackdrop-blur/, `${path.relative(FRONTEND_DIR, f)} must not use backdrop-blur`);
    }
  });

  it("[UX] Public landing page uses neutral wording instead of internal provider 'WAHA'", () => {
    const landingSrc = fs.readFileSync(path.join(FRONTEND_DIR, "app/page.tsx"), "utf8");
    assert.doesNotMatch(landingSrc, /\bWAHA\b/i, "Landing page must not expose internal 'WAHA' wording");
  });
});
