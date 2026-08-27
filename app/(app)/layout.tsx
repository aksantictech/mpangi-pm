import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getLogoIconUrl } from "@/lib/brand";
import { AppShell } from "@/components/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, avatar_url")
    .eq("id", user.id)
    .single();

  return (
    <AppShell
      userName={profile?.full_name ?? user.email ?? "Utilisateur"}
      userRole={profile?.role ?? "consultation"}
      avatarUrl={profile?.avatar_url ?? null}
      logoUrl={getLogoIconUrl()}
    >
      {children}
    </AppShell>
  );
}
