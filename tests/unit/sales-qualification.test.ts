import { describe, expect, it } from "vitest";
import { LeadEvidence, validateQualification } from "../../src/lib/sales-intelligence/qualification";

const source = LeadEvidence.parse({
  sourceUrl: "https://example.com/post/1",
  sourceText: "Need 300 oversized T-shirts for my brand",
  sourceType: "public_comment",
  observedAt: "2026-12-13T00:00:00Z"
});
const result = {
  intent: "explicit_purchase", requirement: "Bulk T-shirts", product: "Oversized T-shirts",
  quantity: 300, evidenceQuote: source.sourceText, language: "English"
};
describe("lead qualification", () => {
  it("scores an evidenced purchase requirement", () => {
    expect(validateQualification(result, source)).toMatchObject({ score: 85, status: "review_required" });
  });
  it("rejects invented evidence", () => {
    expect(() => validateQualification({ ...result, evidenceQuote: "Need 500 hoodies" }, source)).toThrow();
  });
  it("rejects invalid quantity", () => {
    expect(() => validateQualification({ ...result, quantity: -1 }, source)).toThrow();
  });
  it("does not treat general interest as high intent", () => {
    expect(validateQualification({ ...result, intent: "general_interest" }, source).score).toBe(25);
  });
});
