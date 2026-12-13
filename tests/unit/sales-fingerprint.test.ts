import { describe, expect, it } from "vitest";
import { candidateFingerprint } from "../../src/lib/sales-intelligence/fingerprint";
const source = { sourceUrl: "https://example.com/post/1?item=2", sourceText: "Need 300 shirts", sourceType: "public_comment", observedAt: "2026-12-13T00:00:00Z" };
describe("candidate fingerprint", () => {
  it("ignores tracking parameters, fragments, whitespace and observation time", () => {
    expect(candidateFingerprint({ ...source, sourceUrl: source.sourceUrl + "&utm_source=test#top", sourceText: "Need  300 shirts", observedAt: "2026-12-14T00:00:00Z" })).toBe(candidateFingerprint(source));
  });
  it("preserves meaningful query parameters", () => {
    expect(candidateFingerprint({ ...source, sourceUrl: "https://example.com/post/1?item=3" })).not.toBe(candidateFingerprint(source));
  });
  it("distinguishes changed requirements", () => {
    expect(candidateFingerprint({ ...source, sourceText: "Need 500 shirts" })).not.toBe(candidateFingerprint(source));
  });
});
