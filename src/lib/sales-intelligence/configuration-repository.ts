import "server-only";
import { FieldValue, type Transaction } from "firebase-admin/firestore";
import { z } from "zod";
import { membershipSchema } from "@/lib/auth-policy";
import { CrmError, type CrmContext } from "@/lib/firebase/crm-auth";
import { Campaign, Competitor } from "./campaign";

const Id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
export const ConfigurationCommand = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("competitor"), id: Id.optional(), revision: z.number().int().nonnegative(), value: Competitor }),
  z.object({ kind: z.literal("campaign"), id: Id.optional(), revision: z.number().int().nonnegative(), value: Campaign.extend({ competitorIds: z.array(Id).max(100) }) })
]);

async function authorize(tx: Transaction, context: CrmContext) {
  const [company, actor] = await tx.getAll(context.root, context.actor);
  const member = membershipSchema.safeParse(actor.data());
  if (!company.exists || company.get("status") === "archived" || !member.success || member.data.role !== "admin")
    throw new CrmError(403, "Active company administrator access is required.");
}

export async function saveSalesConfiguration(context: CrmContext, input: unknown) {
  const command = ConfigurationCommand.parse(input);
  const collection = context.root.collection(command.kind === "competitor" ? "salesCompetitors" : "salesCampaigns");
  const ref = command.id ? collection.doc(command.id) : collection.doc();
  return context.db.runTransaction(async tx => {
    await authorize(tx, context);
    const current = await tx.get(ref);
    if ((command.id && !current.exists) || Number(current.get("revision") ?? 0) !== command.revision)
      throw new CrmError(409, "Configuration changed. Refresh and retry.");
    if (command.kind === "campaign") {
      const ids = [...new Set(command.value.competitorIds)];
      if (ids.length) {
        const competitors = await tx.getAll(...ids.map(id => context.root.collection("salesCompetitors").doc(id)));
        if (competitors.some(item => !item.exists)) throw new CrmError(400, "Unknown company competitor.");
      }
    }
    const revision = command.revision + 1;
    tx.set(ref, { ...command.value, revision, updatedAt: FieldValue.serverTimestamp(), updatedBy: context.staff.uid });
    tx.create(context.root.collection("auditLogs").doc(), {
      actorId: context.staff.uid, workspaceId: context.root.id, resource: collection.id,
      searchName: collection.id, entityId: ref.id, action: current.exists ? "updated" : "created",
      createdAt: FieldValue.serverTimestamp(), archived: false
    });
    return { id: ref.id, revision };
  });
}

export async function listSalesConfiguration(context: CrmContext) {
  return context.db.runTransaction(async tx => {
    await authorize(tx, context);
    const competitors = await tx.get(context.root.collection("salesCompetitors").orderBy("__name__").limit(101));
    const campaigns = await tx.get(context.root.collection("salesCampaigns").orderBy("__name__").limit(101));
    const revision = z.number().int().positive();
    return {
      competitors: competitors.docs.slice(0, 100).map(doc => ({
        ...Competitor.parse(doc.data()), id: doc.id, revision: revision.parse(doc.get("revision"))
      })),
      campaigns: campaigns.docs.slice(0, 100).map(doc => ({
        ...Campaign.parse(doc.data()), id: doc.id, revision: revision.parse(doc.get("revision"))
      })),
      truncated: competitors.size > 100 || campaigns.size > 100
    };
  });
}
