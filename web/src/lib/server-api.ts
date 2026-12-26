import { cache } from "react";
import type { ClinicDirectory, DirectoryIndex, Doctor, Meta, Town, TownDirectory } from "@/types";

const DEFAULT_BACKEND_URL = "https://doctimings-api.sdx-craft.workers.dev";

export const API_ROOT = `${(process.env.BACKEND_INTERNAL_URL || DEFAULT_BACKEND_URL).replace(/\/+$/, "")}/api/v1`;

export const DIRECTORY_REVALIDATE_SECONDS = 1800;
const TIMEOUT_MS = 8000;

export class ServerApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "ServerApiError";
  }
}

interface RequestOptions {
  revalidate?: number;
  timeoutMs?: number;
}

export const serverFetch = async <T>(path: string, { revalidate = DIRECTORY_REVALIDATE_SECONDS, timeoutMs = TIMEOUT_MS }: RequestOptions = {}): Promise<T | null> => {
  const res = await fetch(`${API_ROOT}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new ServerApiError(`Backend request ${path} failed with ${res.status}`, res.status);
  return (await res.json()) as T;
};

const dataOf = async <T>(path: string, options?: RequestOptions) => (await serverFetch<{ data: T }>(path, options))?.data ?? null;

export const getDirectoryIndex = cache(() => dataOf<DirectoryIndex>("/directory"));

export const getTownDirectory = cache((townId: string, specialty?: string) => {
  const query = specialty ? `?specialty=${encodeURIComponent(specialty)}` : "";
  return dataOf<TownDirectory>(`/directory/towns/${encodeURIComponent(townId)}${query}`);
});

export const getClinicDirectory = cache((id: string) => dataOf<ClinicDirectory>(`/directory/establishments/${encodeURIComponent(id)}`));

export const getDoctorProfile = cache((id: string) => dataOf<Doctor>(`/doctors/${encodeURIComponent(id)}`));

export const getTownList = cache(async () => (await serverFetch<{ data: Town[] }>("/locations/towns"))?.data ?? []);

export const getMeta = cache(() => dataOf<Meta>("/meta", { revalidate: 86400 }));

export const getDirectoryIndexSafe = cache(async () => {
  try {
    return await getDirectoryIndex();
  } catch {
    return null;
  }
});
