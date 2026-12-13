import { crmIdentity, readJson } from "@/lib/firebase/crm-auth";
import { crmJson, crmResponse } from "@/lib/firebase/crm-response";
import { listSalesConfiguration, saveSalesConfiguration } from "@/lib/sales-intelligence/configuration-repository";

export function GET(request: Request) {
  return crmResponse(async () => crmJson(await listSalesConfiguration(await crmIdentity(request, false))));
}

export function POST(request: Request) {
  return crmResponse(async () => {
    const context = await crmIdentity(request, true);
    return crmJson(await saveSalesConfiguration(context, await readJson(request, 32_000)));
  });
}
