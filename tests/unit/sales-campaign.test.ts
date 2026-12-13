import { describe, expect, it } from "vitest";
import { Campaign, Competitor, filterCandidate } from "../../src/lib/sales-intelligence/campaign";

const source = { sourceUrl: "https://example.com/post/1", sourceText: "Need 300 T-shirts, wholesale", sourceType: "public_post", observedAt: "2026-12-13T00:00:00Z" };
const campaign = { name: "Wholesale", enabled: true, keywords: ["t-shirts", "wholesale"], competitorIds: [] };

describe("campaign discovery prefilter", () => {
  it("matches relevant public content without AI", () => {
    expect(filterCandidate(source, campaign)).toMatchObject({ eligible: true, matches: ["t-shirts", "wholesale"] });
  });
  it("skips disabled campaigns", () => {
    expect(filterCandidate(source, { ...campaign, enabled: false }).eligible).toBe(false);
  });
  it("rejects empty keyword lists", () => {
    expect(Campaign.safeParse({ ...campaign, keywords: [] }).success).toBe(false);
  });
  it("rejects credential-bearing and insecure profile URLs", () => {
    for (const profileUrl of ["https://user:pass@example.com", "http://example.com"]) {
      expect(Competitor.safeParse({ name: "Example", profileUrl, enabled: true }).success).toBe(false);
    }
  });
  it("does not match substrings in unrelated words", () => {
    expect(filterCandidate({ ...source, sourceText: "wholesaler" }, campaign).eligible).toBe(false);
  });
});
