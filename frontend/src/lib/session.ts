import { useQuery } from "@tanstack/react-query";
import { apiGet, apiPost } from "./api";
import { queryClient } from "./queryClient";
import type { MeResponse, SessionUser } from "./types";

// The session lives in an httpOnly cookie the backend sets/clears. This module owns the
// react-query cache for it: every sign-out goes through endSession() so one account's
// cached data never renders for the next login on this browser.
export function useSession() {
  const query = useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<MeResponse>("/auth/me"),
    retry: false,
    staleTime: 60_000,
  });
  return { user: query.data?.user ?? null, loading: query.isPending };
}

// Call after a successful login/register — the cookie is already set, refresh the cache.
export function beginSession(): void {
  void queryClient.invalidateQueries({ queryKey: ["me"] });
}

export async function endSession(): Promise<void> {
  try {
    await apiPost("/auth/logout");
  } finally {
    queryClient.clear();
  }
}

export type { SessionUser };
