import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { inlineScriptHashes, policyFor, withPolicy } from "./csp.mjs";

const sha = (s) => `'sha256-${createHash("sha256").update(s, "utf8").digest("base64")}'`;
const page = `<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/><script>window.a = 1;</script></head><body><script type="module" async="">import "/assets/x.js";</script><script src="/assets/y.js"></script></body></html>`;

describe("csp", () => {
  it("hashes inline scripts only, not ones with src", () => {
    expect(inlineScriptHashes(page)).toEqual([sha("window.a = 1;"), sha('import "/assets/x.js";')]);
  });

  it("never allows unsafe-inline, and talks only to the site and GitHub's API", () => {
    const policy = policyFor(page);
    expect(policy).not.toContain("unsafe-inline");
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("connect-src 'self' https://api.github.com;");
  });

  it("puts the policy first in <head>, and replaces it on a second run", () => {
    const once = withPolicy(page);
    expect(once).toMatch(
      /^<!DOCTYPE html><html lang="en"><head><meta http-equiv="Content-Security-Policy"/,
    );
    expect(withPolicy(once)).toBe(once);
  });
});
