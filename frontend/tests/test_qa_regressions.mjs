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
});
