import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { createHash } from "node:crypto";
import { z } from "zod";
import { membershipSchema } from "@/lib/auth-policy";
import { CrmError, type CrmContext } from "@/lib/firebase/crm-auth";
import { LeadEvidence } from "./qualification";
import { candidateFingerprint } from "./fingerprint";
import { filterCandidate } from "./campaign";

const Input = z.object({
  campaignId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
  evidence: LeadEvidence,
  // Adapter supplies a stable, platform-namespaced item identity when available.
  sourceKey: z.string().regex(/^[A-Za-z0-9_-]{1,40}:[A-Za-z0-9_.:-]{1,200}$/).optional()
});

export function ingestionIdentity(raw: unknown) {
  const input = Input.parse(raw);
  return input.sourceKey
    ? createHash("sha256").update(JSON.stringify(["stable", input.sourceKey])).digest("hex")
    : candidateFingerprint(input.evidence);
}

// Internal repository only; callers must establish source provenance before ingestion.
export async function ingestSalesCandidate(context: CrmContext, raw: unknown) {
  const input = Input.parse(raw);
  const id = ingestionIdentity(input);
  const ref = context.root.collection("salesCandidates").doc(id);
  const campaignRef = context.root.collection("salesCampaigns").doc(input.campaignId);
  return context.db.runTransaction(async tx => {
    const [company, actor, campaign, existing] = await tx.getAll(context.root, context.actor, campaignRef, ref);
    const member = membershipSchema.safeParse(actor.data());
    if (!company.exists || company.get("status") === "archived" || !member.success || member.data.role !== "admin")
      throw new CrmError(403, "Active company administrator access is required.");
    if (!campaign.exists) throw new CrmError(404, "Unknown company campaign.");
    const filtered = filterCandidate(input.evidence, campaign.data());
    if (!filtered.eligible) return { status: "filtered" as const };
    if (existing.exists) return { status: "duplicate" as const, id };
    tx.create(ref, {
      evidence: filtered.source, campaignId: input.campaignId, matches: filtered.matches,
      ...(input.sourceKey ? { sourceKey: input.sourceKey } : {}),
      status: "pending_review", createdAt: FieldValue.serverTimestamp(), createdBy: context.staff.uid
    });
    return { status: "created" as const, id };
  });
}
