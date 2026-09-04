import CommandPalette from "@/components/CommandPalette";
import Sidebar from "@/components/Sidebar";
import { getReminders } from "@/lib/notifications";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const reminders = await getReminders();

  return (
    <div className="flex min-h-screen">
      <Sidebar reminders={reminders} />
      <main className="flex-1 overflow-x-hidden bg-[var(--background)] px-6 pb-6 pt-20 sm:px-10 sm:pb-10 md:pt-10">
        {children}
      </main>
      <CommandPalette />
    </div>
  );
}
