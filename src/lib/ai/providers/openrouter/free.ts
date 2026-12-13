import "server-only";
import { z } from "zod";

const Price = z.string().regex(/^0(?:\.0+)?$/);
const Models = z.object({ data: z.array(z.object({
  id: z.string(), pricing: z.record(z.string(), z.unknown()),
  supported_parameters: z.array(z.string()).optional()
})) });
const endpoint = "https://openrouter.ai/api/v1";

export async function listFreeModels(apiKey: string) {
  const response = await fetch(endpoint + "/models", {
    headers: { Authorization: "Bearer " + apiKey },
    cache: "no-store", signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error("Model discovery failed: " + response.status);
  return Models.parse(await response.json()).data.filter(model =>
    model.id.endsWith(":free") &&
    Price.safeParse(model.pricing.prompt).success &&
    Price.safeParse(model.pricing.completion).success &&
    Object.values(model.pricing).every(value => Price.safeParse(value).success)
  );
}

export async function generateFreeText(apiKey: string, modelId: string, system: string, input: string) {
  if (!apiKey || system.length + input.length > 16000) throw new Error("Invalid AI request");
  const models = await listFreeModels(apiKey);
  if (!models.some(model => model.id === modelId)) throw new Error("Model is not verified free");
  const response = await fetch(endpoint + "/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ model: modelId, messages: [
      { role: "system", content: system }, { role: "user", content: input }
    ], max_tokens: 700, provider: { allow_fallbacks: false, max_price: { prompt: 0, completion: 0, request: 0, image: 0 } } }),
    signal: AbortSignal.timeout(30000), cache: "no-store"
  });
  if (!response.ok) throw new Error("AI request failed: " + response.status);
  const result = z.object({ choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1) }).parse(await response.json());
  return result.choices[0].message.content;
}
