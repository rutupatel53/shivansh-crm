import { createHash } from "node:crypto";
import { LeadEvidence } from "./qualification";

export function candidateFingerprint(input: unknown) {
  const source = LeadEvidence.parse(input);
  const url = new URL(source.sourceUrl);
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) {
    if (/^utm_/i.test(key) || ["fbclid", "gclid"].includes(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  const text = source.sourceText.normalize("NFC").replace(/\s+/gu, " ").trim();
  return createHash("sha256").update(JSON.stringify([source.sourceType, url.href, text])).digest("hex");
}
