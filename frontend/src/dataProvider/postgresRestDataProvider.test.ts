import { afterEach, describe, expect, it, vi } from "vitest";
import { postgresRestDataProvider } from "./postgresRestDataProvider";

afterEach(() => vi.unstubAllGlobals());

function response(body: unknown, total?: number) {
  const headers = new Headers(total === undefined ? undefined : { "X-Total-Count": String(total) });
  return new Response(JSON.stringify(body), { status: 200, headers });
}

describe("postgresRestDataProvider", () => {
  it("maps React Admin list parameters to PostgresREST-net pagination and sorting", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([{ id: "1" }], 17));
    vi.stubGlobal("fetch", fetchMock);

    const result = await postgresRestDataProvider().getList("positions", {
      pagination: { page: 2, perPage: 10 },
      sort: { field: "symbol", order: "DESC" },
      filter: { sector: "Technology", q: "MS" },
    });

    expect(result).toEqual({ data: [{ id: "1" }], total: 17 });
    const requestUrl = new URL(fetchMock.mock.calls[0][0], "http://localhost");
    expect(requestUrl.searchParams.get("limit")).toBe("10");
    expect(requestUrl.searchParams.get("offset")).toBe("10");
    expect(requestUrl.searchParams.get("order_by")).toBe("symbol");
    expect(requestUrl.searchParams.get("order_dir")).toBe("DESC");
    expect(requestUrl.searchParams.get("sector")).toBe("Technology");
    expect(JSON.parse(requestUrl.searchParams.get("filter")!)).toEqual([
      { field: "symbol", operator: "LIKE", value: "MS" },
    ]);
  });

  it("encodes record ids when fetching one record", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([{ id: "VOO", symbol: "VOO" }]));
    vi.stubGlobal("fetch", fetchMock);

    const result = await postgresRestDataProvider().getOne("price_ticks", { id: "BRK/B" });

    expect(result.data.id).toBe("VOO");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/price_ticks?id=BRK%2FB",
      expect.objectContaining({ headers: {} }),
    );
  });

  it("removes the synthetic id from PUT payloads", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response({ affected: 1 }));
    vi.stubGlobal("fetch", fetchMock);

    await postgresRestDataProvider().update("positions", {
      id: "4",
      data: { id: "4", shares: 20, symbol: "MSFT" },
      previousData: { id: "4", shares: 10, symbol: "MSFT" },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/positions/4",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ shares: 20, symbol: "MSFT" }),
      }),
    );
  });

  it("surfaces API errors instead of returning a success-shaped value", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response('{"message":"invalid number"}', { status: 400 })),
    );

    await expect(
      postgresRestDataProvider().getOne("positions", { id: "missing" }),
    ).rejects.toThrow("PostgresREST-net request failed (400)");
  });
});
