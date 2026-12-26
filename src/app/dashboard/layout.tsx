import CommandPalette from "@/components/CommandPalette";
import Sidebar from "@/components/Sidebar";
import SectionTabs from "@/components/SectionTabs";
import { computeNavSections } from "@/lib/navigation";
import QuickExpense from "@/components/QuickExpense";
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
      .select("hidden_pages, lock_code_hash, nav_order, nav_labels, is_admin, renovation_mode")
      .maybeSingle(),
  ]);

  const sections = computeNavSections(
    { order: settings?.nav_order ?? undefined, labels: settings?.nav_labels ?? undefined },
    settings?.renovation_mode ?? false,
    settings?.hidden_pages,
  );

  // Wie het Huishoudboekje heeft uitgezet, hoeft ook geen knop om er iets in te zetten.
  const showQuickExpense = sections.some((s) => s.links.some((l) => l.key === "huishoudboekje"));

  return (
    <ToastProvider>
      <div className="flex min-h-screen">
        <Sidebar reminders={reminders} sections={sections} isAdmin={settings?.is_admin ?? false} />
        <main className="page-wash flex-1 overflow-x-hidden px-6 pb-[calc(var(--bottom-nav-space)+4.5rem)] pt-20 sm:px-10 md:pb-10 md:pt-10">
          <div className="mx-auto w-full max-w-6xl">
            <SectionTabs sections={sections} />
            {children}
          </div>
        </main>
        {showQuickExpense && <QuickExpense />}
        <CommandPalette />
        <LockScreen hasLockCode={!!settings?.lock_code_hash} />
      </div>
    </ToastProvider>
  );
}
