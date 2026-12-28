import { QueryClient } from "@tanstack/react-query";

/** Private, short-lived cache for a single mounted authenticated account. */
export function createAccountQueryClient() {
  return new QueryClient();
}

export function mayShowAccount(routeAccountId: string, sessionAccountId: string | null): boolean {
  return Boolean(sessionAccountId && routeAccountId === sessionAccountId);
}
