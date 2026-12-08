import type {
  CreateParams,
  DataProvider,
  DeleteManyParams,
  DeleteParams,
  GetListParams,
  GetManyParams,
  GetManyReferenceParams,
  GetOneParams,
  Identifier,
  RaRecord,
  UpdateManyParams,
  UpdateParams,
} from "react-admin";

type JsonRecord = Record<string, unknown> & RaRecord;

const encodeSegment = (value: Identifier) => encodeURIComponent(String(value));

function addFilters(params: URLSearchParams, filter: Record<string, unknown>) {
  const jsonFilters: Array<{ field: string; operator: string; value: unknown }> = [];

  Object.entries(filter).forEach(([field, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (field === "q") {
      jsonFilters.push({ field: "symbol", operator: "LIKE", value });
      return;
    }
    params.append(field, String(value));
  });

  if (jsonFilters.length) params.set("filter", JSON.stringify(jsonFilters));
}

function cleanWritePayload(data: Record<string, unknown>) {
  const { id: _syntheticId, ...payload } = data;
  return payload;
}

async function request<T>(url: string, init?: RequestInit): Promise<{ body: T; response: Response }> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`PostgresREST-net request failed (${response.status}): ${text || response.statusText}`);
  }

  return { body: (await response.json()) as T, response };
}

function listUrl(resource: string, params: GetListParams | GetManyReferenceParams) {
  const pagination = params.pagination ?? { page: 1, perPage: 25 };
  const sort = params.sort ?? { field: "id", order: "ASC" as const };
  const filter = params.filter ?? {};
  const search = new URLSearchParams({
    limit: String(pagination.perPage),
    offset: String((pagination.page - 1) * pagination.perPage),
    order_by: sort.field,
    order_dir: sort.order,
  });
  addFilters(search, filter);
  return `/${resource}?${search}`;
}

export function postgresRestDataProvider(apiBase = "/api"): DataProvider {
  const url = (path: string) => `${apiBase}${path}`;

  const provider = {
    async getList(resource: string, params: GetListParams) {
      const { body, response } = await request<JsonRecord[]>(url(listUrl(resource, params)));
      const total = Number(response.headers.get("X-Total-Count"));
      return { data: body, total: Number.isFinite(total) ? total : body.length };
    },

    async getOne(resource: string, params: GetOneParams) {
      const { body } = await request<JsonRecord[]>(url(`/${resource}?id=${encodeURIComponent(String(params.id))}`));
      if (!body.length) throw new Error(`${resource} record ${params.id} was not found`);
      return { data: body[0] };
    },

    async getMany(resource: string, params: GetManyParams) {
      const records = await Promise.all(
        params.ids.map(async (id) => {
          const { body } = await request<JsonRecord[]>(url(`/${resource}?id=${encodeURIComponent(String(id))}`));
          return body[0];
        }),
      );
      return { data: records.filter(Boolean) };
    },

    async getManyReference(resource: string, params: GetManyReferenceParams) {
      const filter = { ...params.filter, [params.target]: params.id };
      const { body, response } = await request<JsonRecord[]>(
        url(listUrl(resource, { ...params, filter })),
      );
      const total = Number(response.headers.get("X-Total-Count"));
      return { data: body, total: Number.isFinite(total) ? total : body.length };
    },

    async create(resource: string, params: CreateParams) {
      const { body } = await request<JsonRecord>(url(`/${resource}`), {
        method: "POST",
        body: JSON.stringify(cleanWritePayload(params.data)),
      });
      return { data: body };
    },

    async update(resource: string, params: UpdateParams) {
      await request(url(`/${resource}/${encodeSegment(params.id)}`), {
        method: "PUT",
        body: JSON.stringify(cleanWritePayload(params.data)),
      });
      return { data: { ...params.previousData, ...params.data, id: params.id } };
    },

    async updateMany(resource: string, params: UpdateManyParams) {
      await Promise.all(
        params.ids.map((id) =>
          request(url(`/${resource}/${encodeSegment(id)}`), {
            method: "PUT",
            body: JSON.stringify(cleanWritePayload(params.data)),
          }),
        ),
      );
      return { data: params.ids };
    },

    async delete(resource: string, params: DeleteParams) {
      await request(url(`/${resource}/${encodeSegment(params.id)}`), { method: "DELETE" });
      return { data: params.previousData as JsonRecord };
    },

    async deleteMany(resource: string, params: DeleteManyParams) {
      await Promise.all(
        params.ids.map((id) => request(url(`/${resource}/${encodeSegment(id)}`), { method: "DELETE" })),
      );
      return { data: params.ids };
    },
  };

  return provider as DataProvider;
}

export const dataProvider = postgresRestDataProvider();
