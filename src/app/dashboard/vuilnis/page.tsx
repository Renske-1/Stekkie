import { createClient } from "@/lib/supabase/server";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import PageHeader from "@/components/PageHeader";
import { daysBetween, formatDate, todayISO } from "@/lib/format";
import { fetchVuilnisOphaaldata, type VuilnisOphaling } from "@/lib/vuilnis";
import VuilnisAdresForm from "./VuilnisAdresForm";

export const metadata = { title: "Vuilnis" };

function ophaalLabel(datum: string) {
  const today = todayISO();
  const dagen = daysBetween(today, datum);
  if (dagen === 0) return "Vandaag";
  if (dagen === 1) return "Morgen";
  return formatDate(datum);
}

export default async function VuilnisPage() {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("household_settings")
    .select("vuilnis_bagid, vuilnis_adres")
    .maybeSingle();

  let ophalingen: VuilnisOphaling[] = [];
  let fetchError: string | null = null;

  if (settings?.vuilnis_bagid) {
    try {
      ophalingen = await fetchVuilnisOphaaldata(settings.vuilnis_bagid);
    } catch {
      fetchError = "Kon de afvalkalender op dit moment niet ophalen bij de Afvalstoffendienst. Probeer het later opnieuw.";
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.vuilnis}
        color="success"
        title="Vuilnis"
        subtitle="Wanneer welk afval aan de straat moet, live opgehaald bij de Afvalstoffendienst."
      />

      <VuilnisAdresForm adres={settings?.vuilnis_adres ?? null} />

      {settings?.vuilnis_bagid && fetchError && <p className="text-sm text-danger">{fetchError}</p>}

      {settings?.vuilnis_bagid && !fetchError && ophalingen.length === 0 && (
        <p className="text-sm text-muted">Geen eerstvolgende ophaaldata gevonden voor dit adres.</p>
      )}

      {settings?.vuilnis_bagid && !fetchError && ophalingen.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ophalingen.map((o) => (
            <div key={o.afvalstroomId} className="rounded-xl bg-surface p-5 shadow-sm">
              <p className="text-sm text-muted">{o.label}</p>
              <p className="mt-1 text-xl font-semibold text-[var(--huis-groen)]">{ophaalLabel(o.datum)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
