import { EXPORT_SECTIONS } from "./data";

export default function ExportPage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Exporteren</h1>
        <p className="text-sm text-muted">
          Kies welke onderdelen je wilt downloaden, als PDF of als Excel-bestand.
        </p>
      </div>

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
    </div>
  );
}
