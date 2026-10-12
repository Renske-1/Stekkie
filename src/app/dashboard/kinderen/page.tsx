import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate, todayISO } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { loadKidData } from "@/lib/kidData";
import {
  allowanceStatus,
  approvedBalance,
  KID_COLOR_CLASSES,
  KID_TX_LABEL,
  kidColor,
  pendingIncome,
} from "@/lib/kids";
import type { KidProfile } from "@/lib/kidSession";
import PageHeader from "@/components/PageHeader";
import Card from "@/components/ui/Card";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import { KidCreateForm } from "./KidForms";
import { PayAllowanceButton, ReviewGoalButtons, ReviewTransactionButtons } from "./KidControls";

export const metadata = { title: "Kinderen" };

export default async function KinderenPage() {
  const supabase = await createClient();
  const { data: profiles, error } = await supabase
    .from("kid_profiles")
    .select("kid_id, owner_id, name, username, emoji, color, allowance_amount, allowance_period")
    .order("created_at");

  const kids = (profiles ?? []) as KidProfile[];
  const data = await loadKidData(supabase, kids.map((k) => k.kid_id));
  const today = todayISO();
  const nameOf = new Map(kids.map((k) => [k.kid_id, k.name]));

  const pendingTx = data.transactions.filter((t) => t.status === "in_afwachting");
  const pendingGoals = data.goals.filter((g) => g.status === "voorstel");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        icon={NAV_ICON_PATHS.kinderen}
        color="gold"
        title="Kinderen"
        subtitle="Een eigen omgeving voor je kinderen met zakgeld, bijbaan, sparen en een agenda. Jullie kijken mee en keuren goed."
      />

      {error ? (
        <p className="rounded-xl bg-surface p-5 text-sm text-muted shadow-sm">
          Kinderaccounts zijn nog niet ingeschakeld: de tabellen ontbreken in de database.
        </p>
      ) : (
        <>
          {(pendingTx.length > 0 || pendingGoals.length > 0) && (
            <section aria-labelledby="te-beoordelen" className="flex flex-col gap-3">
              <h2 id="te-beoordelen" className="text-lg font-semibold">
                Te beoordelen ({pendingTx.length + pendingGoals.length})
              </h2>
              <Card className="divide-y divide-border p-0">
                {pendingTx.map((t) => (
                  <div key={t.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm">
                      <p className="font-medium text-foreground">
                        {nameOf.get(t.kid_id)}: {KID_TX_LABEL[t.kind]} van {formatCurrency(t.amount)}
                      </p>
                      <p className="text-xs text-muted">
                        {formatDate(t.date)}
                        {t.note ? ` · ${t.note}` : ""}
                        {t.hours ? ` · ${t.hours} uur` : ""}
                      </p>
                    </div>
                    <ReviewTransactionButtons id={t.id} amount={t.amount} />
                  </div>
                ))}
                {pendingGoals.map((g) => (
                  <div key={g.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm">
                      <p className="font-medium text-foreground">
                        {nameOf.get(g.kid_id)} wil sparen voor {g.emoji} {g.name} ({formatCurrency(g.target_amount)})
                      </p>
                      <p className="text-xs text-muted">
                        {g.needed_by ? `Nodig vóór ${formatDate(g.needed_by)}` : "Geen datum"}
                        {g.needs ? ` · Daarvoor nodig: ${g.needs}` : ""}
                      </p>
                    </div>
                    <ReviewGoalButtons id={g.id} />
                  </div>
                ))}
              </Card>
            </section>
          )}

          {kids.length === 0 ? (
            <Card>
              <p className="text-sm text-muted">
                Je hebt nog geen kinderen toegevoegd. Maak hieronder een account aan; je kind logt dan in met een gebruikersnaam en
                wachtwoord.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {kids.map((kid) => {
                const kidTx = data.transactions.filter((t) => t.kid_id === kid.kid_id);
                const lastPaid = kidTx.find((t) => t.kind === "zakgeld" && t.status === "goedgekeurd")?.date ?? null;
                const allowance = allowanceStatus(kid.allowance_amount === null ? null : Number(kid.allowance_amount), kid.allowance_period, lastPaid, today);
                const colors = KID_COLOR_CLASSES[kidColor(kid.color)];
                return (
                  <Card key={kid.kid_id} className="flex flex-col gap-3">
                    <Link href={`/dashboard/kinderen/${kid.kid_id}`} className="flex items-center gap-3">
                      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${colors.soft}`}>{kid.emoji}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-semibold text-foreground">{kid.name}</span>
                        <span className="block text-xs text-muted">Gebruikersnaam: {kid.username}</span>
                      </span>
                      <span className="text-right">
                        <span className="block text-lg font-semibold text-foreground">{formatCurrency(approvedBalance(kidTx))}</span>
                        {pendingIncome(kidTx) > 0 && <span className="block text-xs text-muted">+ {formatCurrency(pendingIncome(kidTx))} wacht</span>}
                      </span>
                    </Link>
                    {allowance.due && kid.allowance_amount ? (
                      <PayAllowanceButton kidId={kid.kid_id} label={`Zakgeld uitbetalen (${formatCurrency(Number(kid.allowance_amount))})`} />
                    ) : kid.allowance_amount ? (
                      <p className="text-xs text-muted">Volgend zakgeld: {allowance.nextDate ? formatDate(allowance.nextDate) : "-"}</p>
                    ) : (
                      <p className="text-xs text-muted">Geen zakgeld ingesteld.</p>
                    )}
                    <Link href={`/dashboard/kinderen/${kid.kid_id}`} className="text-sm text-accent hover:underline">
                      Bekijk alles van {kid.name} →
                    </Link>
                  </Card>
                );
              })}
            </div>
          )}

          <CollapsibleSection
            id="kind-toevoegen"
            title="Kind toevoegen"
            subtitle="Maak een eigen inlog aan voor je kind."
            defaultCollapsed={kids.length > 0}
          >
            <Card>
              <KidCreateForm />
            </Card>
          </CollapsibleSection>
        </>
      )}
    </div>
  );
}
