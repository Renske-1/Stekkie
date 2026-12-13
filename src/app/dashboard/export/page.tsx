import Link from "next/link";
import Input from "@/components/ui/Input";
import PageHeader from "@/components/PageHeader";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { EXPORT_SECTIONS } from "./data";

export const metadata = { title: "Exporteren" };

export default function ExportPage() {
  const currentYear = new Date().getFullYear();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.exporteren}
        color="accent"
        title="Exporteren"
        subtitle="Kies welke onderdelen je wilt downloaden, als PDF of als Excel-bestand."
      />

      <form method="get" className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {EXPORT_SECTIONS.map((section) => (
            <label key={section.key} className="flex items-center gap-2 text-sm text-foreground">
              <input type="checkbox" name="section" value={section.key} defaultChecked />
              {section.label}
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 border-t border-border pt-4">
          <button
            type="submit"
            formAction="/dashboard/export/pdf"
            className="rounded-lg bg-[var(--huis-accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            Download als PDF
          </button>
          <button
            type="submit"
            formAction="/dashboard/export/excel"
            className="rounded-lg border border-border px-4 py-2 text-sm text-foreground hover:bg-black/5"
          >
            Download als Excel
          </button>
        </div>
      </form>

      <form
        method="get"
        action="/dashboard/export/belasting"
        className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm"
      >
        <div>
          <h2 className="text-sm font-medium text-foreground">Belastingjaaroverzicht</h2>
          <p className="mt-1 text-xs text-muted">
            Verzamelt cijfers om zelf in te vullen bij je aangifte — geen belastingadvies en geen
            berekende aftrek. Uitgaven die je in het Huishoudboekje als aftrekbaar markeert (zorgkosten, giften,
            studiekosten), staan er ook in.{" "}
            <Link href="/dashboard/export/aangifte" className="text-[var(--huis-accent)] hover:underline">
              Bekijk ze eerst per jaar in de app
            </Link>
            .
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input label="Jaar" type="number" name="year" defaultValue={currentYear} required />
          <Input label="Betaalde hypotheekrente (€)" type="number" name="rente" step="0.01" min="0" />
          <Input label="WOZ-waarde (€)" type="number" name="woz" step="0.01" min="0" />
        </div>
        <button
          type="submit"
          className="w-fit rounded-lg border border-border px-4 py-2 text-sm text-foreground hover:bg-black/5"
        >
          Download jaaroverzicht (PDF)
        </button>
      </form>
    </div>
  );
}
