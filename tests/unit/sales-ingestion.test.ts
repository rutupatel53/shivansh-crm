import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/firebase/crm-auth", () => ({ CrmError: Error }));
import { ingestionIdentity } from "../../src/lib/sales-intelligence/ingestion-repository";

const input = { campaignId: "campaign1", evidence: { sourceUrl: "https://example.com/post/1", sourceText: "Need shirts", sourceType: "public_comment", observedAt: "2026-12-13T00:00:00Z" } };
describe("sales ingestion identity", () => {
  it("distinguishes identical comments with different stable IDs", () => {
    expect(ingestionIdentity({ ...input, sourceKey: "example:1" })).not.toBe(ingestionIdentity({ ...input, sourceKey: "example:2" }));
  });
  it("deduplicates stable IDs across campaigns and edits", () => {
    expect(ingestionIdentity({ ...input, sourceKey: "example:1" })).toBe(ingestionIdentity({ ...input, campaignId: "campaign2", sourceKey: "example:1", evidence: { ...input.evidence, sourceText: "Need more shirts" } }));
  });
  it("uses normalized fallback without stable identity", () => {
    expect(ingestionIdentity(input)).toBe(ingestionIdentity({ ...input, evidence: { ...input.evidence, sourceUrl: input.evidence.sourceUrl + "?utm_source=test" } }));
  });
  it("rejects malformed stable IDs", () => {
    expect(() => ingestionIdentity({ ...input, sourceKey: "../bad" })).toThrow();
  });
});
