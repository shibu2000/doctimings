import type { Doctor, LiveResponse, Meta, SearchApiResponse, StatEventType, Town } from "@/types";

const API_BASE = "/api/v1";
const DIRECT_API = `${(process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "")}${API_BASE}`;
const EVENTS_URL = `${DIRECT_API}/events`;

export interface FetchDoctorsParams {
  q?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  specialty?: string;
  dayOfWeek?: string;
  availableOnly?: boolean;
  page?: number;
  limit?: number;
}

export interface TownsResponse {
  data: Town[];
  defaultLocation: Omit<Town, "doctorCount" | "establishmentCount"> | null;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const getJson = async <T>(path: string, signal?: AbortSignal): Promise<T> => {
  const res = await fetch(path, { headers: { Accept: "application/json" }, cache: "no-store", signal });
  if (!res.ok) throw new ApiError(`Request failed (${res.status})`, res.status);
  return res.json() as Promise<T>;
};

export const fetchDoctors = (params: FetchDoctorsParams = {}, signal?: AbortSignal) => {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.latitude !== undefined) search.set("latitude", String(params.latitude));
  if (params.longitude !== undefined) search.set("longitude", String(params.longitude));
  if (params.radiusKm !== undefined) search.set("radiusKm", String(params.radiusKm));
  if (params.specialty && params.specialty !== "All") search.set("specialty", params.specialty);
  if (params.dayOfWeek) search.set("dayOfWeek", params.dayOfWeek);
  if (params.availableOnly) search.set("availableOnly", "true");
  if (params.page) search.set("page", String(params.page));
  if (params.limit) search.set("limit", String(params.limit));
  return getJson<SearchApiResponse>(`${API_BASE}/search?${search}`, signal);
};

export const fetchDoctor = async (id: string, signal?: AbortSignal) =>
  (await getJson<{ data: Doctor }>(`${API_BASE}/doctors/${encodeURIComponent(id)}`, signal)).data;

export const fetchTowns = () => getJson<TownsResponse>(`${API_BASE}/locations/towns`);

export const fetchLive = (signal?: AbortSignal) => getJson<LiveResponse>(`${API_BASE}/live`, signal);

let metaRequest: Promise<Meta> | null = null;

export const fetchMeta = () => {
  metaRequest ??= getJson<{ data: Meta }>(`${API_BASE}/meta`).then(
    ({ data }) => data,
    (err) => {
      metaRequest = null;
      throw err;
    }
  );
  return metaRequest;
};

export const trackEvent = (type: StatEventType, establishmentId: string | undefined, doctorId?: string) => {
  if (!establishmentId || typeof window === "undefined") return;
  try {
    fetch(EVENTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(doctorId ? { type, establishmentId, doctorId } : { type, establishmentId }),
      keepalive: true,
      credentials: "omit",
    }).catch(() => undefined);
  } catch {}
};

export type ReportIssueType = "doc_unavailable" | "sched_change" | "no_longer_practices" | "info_incorrect" | "est_closed" | "other";

export interface ReportInput {
  doctorId?: string;
  establishmentId?: string;
  issueType: ReportIssueType;
  issueTitle: string;
  description: string;
  reporterPhone?: string;
}

export const submitReport = async (input: ReportInput) => {
  const res = await fetch(`${DIRECT_API}/reports`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(input),
    credentials: "omit",
  });
  if (res.ok) return;
  const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
  throw new ApiError(body?.error?.message ?? `Request failed (${res.status})`, res.status);
};
