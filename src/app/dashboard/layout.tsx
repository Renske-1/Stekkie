import CommandPalette from "@/components/CommandPalette";
import Sidebar from "@/components/Sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 overflow-x-auto bg-[var(--background)] px-6 pb-6 pt-20 sm:px-10 sm:pb-10 md:pt-10">
        {children}
      </main>
      <CommandPalette />
    </div>
  );
}
