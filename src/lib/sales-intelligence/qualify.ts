import "server-only";
import { generateFreeText } from "../ai/providers/openrouter/free";
import { LeadEvidence, qualificationPrompt, validateQualification } from "./qualification";

export async function qualifyPublicLead(input: unknown, config: {
  apiKey: string;
  modelId: string;
  approvedPublicDataProcessing: boolean;
}) {
  if (!config.approvedPublicDataProcessing) throw new Error("Provider privacy approval required");
  const source = LeadEvidence.parse(input);
  const raw = await generateFreeText(config.apiKey, config.modelId, qualificationPrompt,
    JSON.stringify({ sourceText: source.sourceText, sourceType: source.sourceType }));
  const normalized = raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i, "").replace(/\s*\x60\x60\x60$/, "");
  return { source, qualification: validateQualification(JSON.parse(normalized), source) };
}
