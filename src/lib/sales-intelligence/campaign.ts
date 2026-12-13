import { z } from "zod";
import { LeadEvidence } from "./qualification";
import { keywordFinder } from "./keyword-finder";

export const Campaign = z.object({
  name: z.string().trim().min(1).max(100),
  enabled: z.boolean(),
  keywords: z.array(z.string().trim().min(1).max(100)).min(1).max(100),
  competitorIds: z.array(z.string().min(1).max(128)).max(100)
});

export const Competitor = z.object({
  name: z.string().trim().min(1).max(100),
  profileUrl: z.url().refine(value => {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  }),
  enabled: z.boolean()
});

// Pure prefilter; caller must authorize the workspace before loading configuration.
export function filterCandidate(raw: unknown, campaignInput: unknown) {
  const source = LeadEvidence.parse(raw);
  const campaign = Campaign.parse(campaignInput);
  const matches = campaign.enabled ? keywordFinder(campaign.keywords)(source.sourceText.normalize("NFC")) : [];
  return { source, matches, eligible: matches.length > 0 };
}
