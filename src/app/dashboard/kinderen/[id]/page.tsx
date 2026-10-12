import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate, todayISO } from "@/lib/format";
import { NAV_ICON_PATHS } from "@/lib/navigation";
import { loadKidData } from "@/lib/kidData";
import {
  allowanceStatus,
  approvedBalance,
  freeBalance,
  goalProgress,
  goalSaved,
  KID_COLOR_CLASSES,
  KID_TX_LABEL,
  kidColor,
  nextBirthday,
  PERIOD_LABEL,
  pendingIncome,
  subscriptionsMonthly,
  totalSaved,
} from "@/lib/kids";
import type { KidProfile } from "@/lib/kidSession";
import PageHeader from "@/components/PageHeader";
import Card from "@/components/ui/Card";
import CollapsibleSection from "@/components/ui/CollapsibleSection";
import ConfirmDeleteButton from "@/components/ui/ConfirmDeleteButton";
import StatCard, { StatGrid } from "@/components/ui/StatCard";
import { deleteKid } from "../actions";
import { KidEditForm, ResetPasswordButton } from "../KidForms";
import { BoughtForm, ParentTransactionForm, PayAllowanceButton, ReviewGoalButtons, ReviewTransactionButtons } from "../KidControls";

export const metadata = { title: "Kind" };

const STATUS_LABEL = { voorstel: "Wacht op jullie", actief: "Bezig", gekocht: "Gekocht", afgewezen: "Afgewezen" } as const;

export default async function KindDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("kid_profiles")
    .select("kid_id, owner_id, name, username, emoji, color, allowance_amount, allowance_period")
    .eq("kid_id", id)
    .maybeSingle();
  if (!profile) notFound();
  const kid = profile as KidProfile;

  const data = await loadKidData(supabase, [id]);
  const today = todayISO();
  const colors = KID_COLOR_CLASSES[kidColor(kid.color)];

  const balance = approvedBalance(data.transactions);
  const saved = totalSaved(data.deposits);
  const pendingTx = data.transactions.filter((t) => t.status === "in_afwachting");
  const lastPaid = data.transactions.find((t) => t.kind === "zakgeld" && t.status === "goedgekeurd")?.date ?? null;
  const allowanceAmount = kid.allowance_amount === null ? null : Number(kid.allowance_amount);
  const allowance = allowanceStatus(allowanceAmount, kid.allowance_period, lastPaid, today);

  const upcomingBirthdays = data.birthdays
    .map((b) => ({ b, next: nextBirthday({ month: b.birth_month, day: b.birth_day, year: b.birth_year }, today) }))
    .sort((a, b) => a.next.daysUntil - b.next.daysUntil)
    .slice(0, 5);
  const upcomingEvents = data.events.filter((e) => (e.end_date ?? e.date) >= today).slice(0, 8);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/dashboard/kinderen" className="text-sm text-muted hover:text-foreground">
          ← Alle kinderen
        </Link>
      </div>
      <PageHeader icon={NAV_ICON_PATHS.kinderen} color="gold" title={`${kid.emoji} ${kid.name}`} subtitle={`Gebruikersnaam: ${kid.username}`} />

      <StatGrid columns={4}>
        <StatCard label="Saldo" value={formatCurrency(balance)} tone="neutral" />
        <StatCard label="Vrij te besteden" value={formatCurrency(freeBalance(data.transactions, data.deposits))} tone="positive" />
        <StatCard label="In spaarpotjes" value={formatCurrency(saved)} tone="muted" />
        <StatCard label="Wacht op goedkeuring" value={formatCurrency(pendingIncome(data.transactions))} tone={pendingTx.length ? "negative" : "muted"} />
      </StatGrid>

      {(pendingTx.length > 0 || data.goals.some((g) => g.status === "voorstel")) && (
        <section aria-labelledby="beoordelen" className="flex flex-col gap-3">
          <h2 id="beoordelen" className="text-lg font-semibold">
            Te beoordelen
          </h2>
          <Card className="divide-y divide-border p-0">
            {pendingTx.map((t) => (
              <div key={t.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm">
                  <span className="font-medium">
                    {KID_TX_LABEL[t.kind]} van {formatCurrency(t.amount)}
                  </span>
                  <span className="block text-xs text-muted">
                    {formatDate(t.date)}
                    {t.note ? ` · ${t.note}` : ""}
                    {t.hours ? ` · ${t.hours} uur` : ""}
                  </span>
                </p>
                <ReviewTransactionButtons id={t.id} amount={t.amount} />
              </div>
            ))}
            {data.goals
              .filter((g) => g.status === "voorstel")
              .map((g) => (
                <div key={g.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm">
                    <span className="font-medium">
                      Spaarpotje {g.emoji} {g.name} ({formatCurrency(g.target_amount)})
                    </span>
                    <span className="block text-xs text-muted">
                      {g.needed_by ? `Nodig vóór ${formatDate(g.needed_by)}` : "Geen datum"}
                      {g.needs ? ` · Daarvoor nodig: ${g.needs}` : ""}
                    </span>
                  </p>
                  <ReviewGoalButtons id={g.id} />
                </div>
              ))}
          </Card>
        </section>
      )}

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Zakgeld</h2>
        {allowanceAmount ? (
          <>
            <p className="text-sm text-muted">
              {formatCurrency(allowanceAmount)} per {kid.allowance_period}.{" "}
              {lastPaid ? `Laatst uitbetaald op ${formatDate(lastPaid)}.` : "Nog niet uitbetaald."}
              {!allowance.due && allowance.nextDate ? ` Volgende keer: ${formatDate(allowance.nextDate)}.` : ""}
            </p>
            <PayAllowanceButton
              kidId={kid.kid_id}
              label={allowance.due ? `Zakgeld uitbetalen (${formatCurrency(allowanceAmount)})` : `Nu alvast uitbetalen (${formatCurrency(allowanceAmount)})`}
            />
          </>
        ) : (
          <p className="text-sm text-muted">Er is geen zakgeld ingesteld. Dat kun je onderaan bij Instellingen doen.</p>
        )}
        <p className="text-xs text-muted">Stekkie houdt alleen bij hoeveel geld je kind heeft; het echte geld geef je zelf mee of maak je zelf over.</p>
      </Card>

      <CollapsibleSection id="kind-boeken" title="Geld erbij of eraf boeken" subtitle="Bijvoorbeeld een cadeau van opa of een correctie." defaultCollapsed>
        <Card>
          <ParentTransactionForm kidId={kid.kid_id} />
        </Card>
      </CollapsibleSection>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Spaarpotjes</h2>
        {data.goals.length === 0 ? (
          <Card>
            <p className="text-sm text-muted">Nog geen spaarpotjes.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {data.goals.map((g) => {
              const goalSavedAmount = goalSaved(data.deposits, g.id);
              const progress = goalProgress(g.target_amount, goalSavedAmount, g.needed_by, today);
              return (
                <Card key={g.id} className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-foreground">
                      {g.emoji} {g.name}
                    </p>
                    <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs text-muted">{STATUS_LABEL[g.status]}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-black/10" role="progressbar" aria-valuenow={progress.pct} aria-valuemin={0} aria-valuemax={100}>
                    <div className={`h-full ${colors.bg}`} style={{ width: `${progress.pct}%` }} />
                  </div>
                  <p className="text-xs text-muted">
                    {formatCurrency(goalSavedAmount)} van {formatCurrency(g.target_amount)}
                    {g.needed_by ? ` · nodig vóór ${formatDate(g.needed_by)}` : ""}
                    {g.status === "actief" && progress.perWeek ? ` · ${formatCurrency(progress.perWeek)} per week` : ""}
                  </p>
                  {g.needs && <p className="text-xs text-muted">Nodig: {g.needs}</p>}
                  {g.status === "actief" && <BoughtForm goalId={g.id} saved={goalSavedAmount} />}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Geldboekje</h2>
        <Card className="divide-y divide-border p-0">
          {data.transactions.length === 0 ? (
            <p className="p-4 text-sm text-muted">Nog niets geboekt.</p>
          ) : (
            data.transactions.slice(0, 40).map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate text-foreground">{t.note || KID_TX_LABEL[t.kind]}</span>
                  <span className="block text-xs text-muted">
                    {formatDate(t.date)} · {KID_TX_LABEL[t.kind]}
                    {t.status === "in_afwachting" ? " · wacht op goedkeuring" : t.status === "afgewezen" ? " · afgewezen" : ""}
                  </span>
                </span>
                <span className={`shrink-0 font-medium ${t.status !== "goedgekeurd" ? "text-muted line-through" : t.amount < 0 ? "text-danger" : "text-[var(--huis-groen)]"}`}>
                  {t.amount > 0 ? "+" : ""}
                  {formatCurrency(t.amount)}
                </span>
              </div>
            ))
          )}
        </Card>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="flex flex-col gap-2">
          <h2 className="font-semibold">Abonnementen</h2>
          {data.subscriptions.length === 0 ? (
            <p className="text-sm text-muted">Geen abonnementen.</p>
          ) : (
            <>
              {data.subscriptions.map((s) => (
                <p key={s.id} className="flex justify-between text-sm">
                  <span>
                    {s.emoji} {s.name}
                  </span>
                  <span className="text-muted">
                    {formatCurrency(s.amount)} {PERIOD_LABEL[s.period]}
                  </span>
                </p>
              ))}
              <p className="mt-1 border-t border-border pt-2 text-xs text-muted">
                Samen ongeveer {formatCurrency(subscriptionsMonthly(data.subscriptions))} per maand
              </p>
            </>
          )}
        </Card>

        <Card className="flex flex-col gap-2">
          <h2 className="font-semibold">Verjaardagen</h2>
          {upcomingBirthdays.length === 0 ? (
            <p className="text-sm text-muted">Geen verjaardagen.</p>
          ) : (
            upcomingBirthdays.map(({ b, next }) => (
              <p key={b.id} className="flex justify-between text-sm">
                <span>
                  {b.name}
                  {next.turning ? ` (${next.turning})` : ""}
                </span>
                <span className="text-muted">{next.daysUntil === 0 ? "vandaag" : `over ${next.daysUntil} dagen`}</span>
              </p>
            ))
          )}
        </Card>

        <Card className="flex flex-col gap-2">
          <h2 className="font-semibold">Agenda</h2>
          {upcomingEvents.length === 0 ? (
            <p className="text-sm text-muted">Geen afspraken.</p>
          ) : (
            upcomingEvents.map((e) => (
              <p key={e.id} className="flex justify-between gap-2 text-sm">
                <span className="truncate">{e.title}</span>
                <span className="shrink-0 text-muted">{formatDate(e.date)}</span>
              </p>
            ))
          )}
          <p className="text-xs text-muted">Gedeelde afspraken staan ook in jullie eigen agenda.</p>
        </Card>
      </div>

      <CollapsibleSection id="kind-instellingen" title="Instellingen" subtitle="Naam, plaatje, zakgeld, wachtwoord en verwijderen." defaultCollapsed>
        <Card className="flex flex-col gap-6">
          <KidEditForm
            kidId={kid.kid_id}
            defaults={{
              name: kid.name,
              emoji: kid.emoji,
              color: kid.color,
              allowance_amount: allowanceAmount,
              allowance_period: kid.allowance_period,
            }}
          />
          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <ResetPasswordButton kidId={kid.kid_id} />
            <ConfirmDeleteButton
              action={deleteKid.bind(null, kid.kid_id)}
              label={`Account van ${kid.name} verwijderen`}
              confirmText="Alles van dit kind wordt definitief verwijderd. Weet je het zeker?"
              className="w-fit text-sm text-danger hover:underline"
            />
          </div>
        </Card>
      </CollapsibleSection>
    </div>
  );
}
