import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  identity: vi.fn(), read: vi.fn(), list: vi.fn(), save: vi.fn()
}));
vi.mock("@/lib/firebase/crm-auth", () => ({ crmIdentity: mocks.identity, readJson: mocks.read }));
vi.mock("@/lib/firebase/crm-response", () => ({
  crmResponse: async (fn: () => Promise<Response>) => fn(),
  crmJson: (data: unknown) => Response.json(data)
}));
vi.mock("@/lib/sales-intelligence/configuration-repository", () => ({
  listSalesConfiguration: mocks.list, saveSalesConfiguration: mocks.save
}));
import { GET, POST } from "@/app/api/sales-configuration/route";
describe("sales configuration route", () => {
  beforeEach(() => vi.resetAllMocks());
  it("uses authenticated workspace context for reads", async () => {
    const request = new Request("https://example.com/api/sales-configuration?workspace=demo");
    const context = { workspace: "demo" };
    mocks.identity.mockResolvedValue(context);
    mocks.list.mockResolvedValue({ competitors: [], campaigns: [] });
    await GET(request);
    expect(mocks.identity).toHaveBeenCalledWith(request, false);
    expect(mocks.list).toHaveBeenCalledWith(context);
  });
  it("does not read or save a body when authorization fails", async () => {
    mocks.identity.mockRejectedValue(new Error("Forbidden"));
    const request = new Request("https://example.com/api/sales-configuration", { method: "POST" });
    await expect(POST(request)).rejects.toThrow("Forbidden");
    expect(mocks.identity).toHaveBeenCalledWith(request, true);
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it("bounds mutation input and delegates to scoped repository", async () => {
    const request = new Request("https://example.com/api/sales-configuration", { method: "POST" });
    const context = { workspace: "demo" };
    const input = { kind: "competitor" };
    mocks.identity.mockResolvedValue(context);
    mocks.read.mockResolvedValue(input);
    mocks.save.mockResolvedValue({ id: "example", revision: 1 });
    await POST(request);
    expect(mocks.read).toHaveBeenCalledWith(request, 32000);
    expect(mocks.save).toHaveBeenCalledWith(context, input);
  });
});
