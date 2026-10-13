import CommandPalette from "@/components/CommandPalette";
import Sidebar from "@/components/Sidebar";
import LockScreen from "@/components/LockScreen";
import ToastProvider from "@/components/ToastProvider";
import { getReminders } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";
import { getCurrentKid } from "@/lib/kidSession";
import { getCurrentViewer } from "@/lib/viewerSession";
import { redirect } from "next/navigation";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Een kindaccount hoort in de kinderomgeving, niet in het dashboard van de ouders.
  if (await getCurrentKid()) redirect("/kind");
  if (await getCurrentViewer()) redirect("/noodmap");

  const supabase = await createClient();
  const [reminders, { data: settings }] = await Promise.all([
    getReminders(),
    supabase
      .from("house_settings")
      .select("hidden_pages, lock_code_hash, nav_order, nav_groups, nav_labels, is_admin, renovation_mode")
      .maybeSingle(),
  ]);

  const hiddenPages = settings?.hidden_pages ?? [];
  const navConfig = {
    groups: settings?.nav_groups ?? undefined,
    order: settings?.nav_order ?? undefined,
    labels: settings?.nav_labels ?? undefined,
  };

  return (
    <ToastProvider>
      <div className="flex min-h-screen">
        <Sidebar
          reminders={reminders}
          hiddenPages={hiddenPages}
          navConfig={navConfig}
          isAdmin={settings?.is_admin ?? false}
          renovationMode={settings?.renovation_mode ?? false}
        />
        <main className="page-wash flex-1 overflow-x-hidden px-6 pb-6 pt-20 sm:px-10 sm:pb-10 md:pt-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
        <CommandPalette />
        <LockScreen hasLockCode={!!settings?.lock_code_hash} />
      </div>
    </ToastProvider>
  );
}
