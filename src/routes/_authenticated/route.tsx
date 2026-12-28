import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createAccountQueryClient, mayShowAccount } from "@/lib/account-query-cache";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthenticatedOutlet,
});

function AccountCacheBoundary({ children }: { children: ReactNode }) {
  // An old in-flight request or mutation can only update the old account client.
  const [client] = useState(createAccountQueryClient);
  useEffect(() => () => { client.clear(); }, [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function AuthenticatedOutlet() {
  const { user } = Route.useRouteContext();
  const [sessionAccountId, setSessionAccountId] = useState<string | null>(user.id);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionAccountId(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Hide the old account immediately while the verified route context catches up.
  if (!mayShowAccount(user.id, sessionAccountId)) {
    return <p role="status" className="p-8 text-center text-ink-soft">جارٍ التحقق من الحساب…</p>;
  }
  return <AccountCacheBoundary key={user.id}><Outlet /></AccountCacheBoundary>;
}
