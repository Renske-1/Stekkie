"use client";

import { useEffect, useRef, useState } from "react";
import { formatCurrency } from "@/lib/format";
import {
  clothingEstimate,
  energyEstimate,
  foodEstimate,
  hairEstimate,
  healthInsuranceEstimate,
  insuranceEstimate,
  internetTvEstimate,
  judge,
  mobileEstimate,
  municipalEstimate,
  personalCareEstimate,
  personsIn,
  roundEuro,
  schoolEstimate,
  sportEstimate,
  streamingEstimate,
  sumRanges,
  waterEstimate,
  type BuildPeriod,
  type Range,
  type HairInput,
  type Heating,
  type Household,
  type HomeType,
  type Tenure,
  type UsageStyle,
  type Verdict,
} from "@/lib/benchmarks";
import type { BudgetMatch } from "@/lib/rekenhulpMatch";
import type { RekenhulpProfile } from "@/lib/rekenhulpProfile";
import { saveRekenhulpProfile } from "./actions";

const card = "rounded-xl bg-surface p-5 shadow-sm";

function Stepper({
  label,
  hint,
  value,
  onChange,
  min = 0,
  max = 10,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}) {
  const button =
    "flex h-9 w-9 items-center justify-center rounded-lg border border-border text-lg text-foreground hover:bg-black/5 disabled:opacity-30";
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm text-foreground">{label}</p>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" className={button} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`${label}: één minder`}>
          −
        </button>
        <span className="w-6 text-center text-base font-semibold text-foreground" aria-live="polite">
          {value}
        </span>
        <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`${label}: één meer`}>
          +
        </button>
      </div>
    </div>
  );
}

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-sm text-foreground">{label}</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={`rounded-full px-4 py-2 text-sm transition ${
                active ? "bg-[var(--huis-accent)] text-white" : "border border-border text-foreground hover:bg-black/5"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const VERDICT: Record<Verdict, { label: string; className: string }> = {
  krap: { label: "Krap begroot", className: "bg-danger/10 text-danger" },
  realistisch: { label: "Realistisch", className: "bg-success/10 text-[var(--huis-groen)]" },
  ruim: { label: "Ruim begroot", className: "bg-yellow-500/10 text-yellow-700" },
};

function RangeBar({ range, mine }: { range: Range; mine: number | null }) {
  const max = Math.max(range.high, mine ?? 0, 1) * 1.1;
  const pct = (n: number) => `${Math.min(100, Math.max(0, (n / max) * 100))}%`;
  return (
    <div className="relative mt-2 h-2.5 w-full rounded-full bg-black/10" aria-hidden="true">
      <div
        className="absolute h-2.5 rounded-full bg-[var(--huis-groen)]/35"
        style={{ left: pct(range.low), width: `${Math.max(1, ((range.high - range.low) / max) * 100)}%` }}
      />
      <div className="absolute -top-0.5 h-3.5 w-1 rounded bg-[var(--huis-groen)]" style={{ left: pct(range.typical) }} />
      {mine !== null && <div className="absolute -top-1 h-4.5 w-1 rounded bg-foreground" style={{ left: pct(mine) }} />}
    </div>
  );
}

type Row = { key: string; label: string; source: string; range: Range };

export default function Rekenhulp({ initialProfile, matches }: { initialProfile: RekenhulpProfile; matches: Record<string, BudgetMatch> }) {
  const [household, setHousehold] = useState<Household>(initialProfile.household);
  const [homeType, setHomeType] = useState<HomeType>(initialProfile.homeType);
  const [buildPeriod, setBuildPeriod] = useState<BuildPeriod>(initialProfile.buildPeriod);
  const [heating, setHeating] = useState<Heating>(initialProfile.heating);
  const [usage, setUsage] = useState<UsageStyle>(initialProfile.usage);
  const [tenure, setTenure] = useState<Tenure>(initialProfile.tenure);
  const [kidsWithClub, setKidsWithClub] = useState(initialProfile.kidsWithClub);
  const [hair, setHair] = useState<HairInput>(initialProfile.hair);
  // Jouw bedragen beginnen met wat er in Vast budget staat; je kunt ze altijd aanpassen.
  const [mine, setMine] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(matches).map(([key, match]) => [key, String(match.amount)])),
  );
  const [saveState, setSaveState] = useState<"idle" | "saved" | "failed">("idle");

  // Het huishouden wordt vanzelf bewaard (kort na de laatste wijziging), voor jullie allebei.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      saveRekenhulpProfile({ household, homeType, buildPeriod, heating, usage, tenure, kidsWithClub, hair })
        .then(() => setSaveState("saved"))
        .catch(() => setSaveState("failed"));
    }, 800);
    return () => clearTimeout(timer);
  }, [household, homeType, buildPeriod, heating, usage, tenure, kidsWithClub, hair]);

  const persons = personsIn(household);
  const adultsForInsurance = household.adults;
  const set = (key: keyof Household) => (value: number) => setHousehold((h) => ({ ...h, [key]: value }));
  const setHairPart = (part: keyof HairInput, field: "people" | "price" | "weeks", value: number) =>
    setHair((h) => ({ ...h, [part]: { ...h[part], [field]: value } }));

  const energy = energyEstimate({ persons, homeType, buildPeriod, heating, usage });

  const rows: Row[] = [
    { key: "boodschappen", label: "Boodschappen (eten en drinken)", source: "Nibud-minimum + eigen opslag", range: foodEstimate(household) },
    ...(heating === "gas"
      ? [{ key: "gas", label: "Gas", source: "Nibud, juni 2026", range: energy.gas }]
      : []),
    { key: "stroom", label: heating === "gas" ? "Stroom" : "Stroom (incl. warmtepomp)", source: "Nibud, juni 2026", range: energy.electricity },
    { key: "water", label: "Water", source: "Nibud, januari 2026", range: waterEstimate(persons) },
    { key: "drogist", label: "Persoonlijke verzorging (drogist)", source: "Schatting", range: personalCareEstimate(household) },
    { key: "kapper", label: "Kapper", source: "Jouw invoer", range: hairEstimate(hair) },
    { key: "kleding", label: "Kleding en schoenen", source: "Schatting", range: clothingEstimate(household) },
    { key: "zorg", label: "Zorgverzekering + eigen risico", source: "Keuze, 2026", range: healthInsuranceEstimate(adultsForInsurance) },
    {
      key: "gemeente",
      label: "Gemeentelijke lasten (OZB, afval, riool)",
      source: "COELO, Atlas van de lokale lasten 2026 (landelijk gemiddelde)",
      range: municipalEstimate(tenure, persons),
    },
    { key: "verzekeringen", label: "Overige verzekeringen (inboedel, aansprakelijkheid)", source: "Schatting, naar vergelijkers", range: insuranceEstimate(tenure, persons) },
    { key: "internet", label: "Internet en tv", source: "Keuze: € 60 – € 80, plus schatting", range: internetTvEstimate(persons) },
    { key: "mobiel", label: "Mobiele telefoons", source: "Pricewise 2024, plus schatting", range: mobileEstimate(household) },
    { key: "streaming", label: "Streamingdiensten", source: "Schatting", range: streamingEstimate(persons) },
    { key: "school", label: "School (ouderbijdrage, schoolreisjes)", source: "Schatting, naar gemiddelde ouderbijdragen", range: schoolEstimate(household) },
    { key: "sport", label: "Sport, club of muziekles voor de kinderen", source: "Schatting", range: sportEstimate(Math.min(kidsWithClub, household.teens + household.kids9to13 + household.kids4to8)) },
  ];
  const visible = rows.filter((r) => r.range.typical > 0 || r.key === "kapper");
  const total = sumRanges(rows.map((r) => r.range));
  const mineTotal = visible.reduce((sum, r) => sum + (Number(mine[r.key]) || 0), 0);
  const filled = visible.filter((r) => mine[r.key] !== undefined && mine[r.key] !== "").length;

  const numberInput =
    "w-24 rounded-lg border border-border bg-surface px-2 py-1.5 text-right text-sm focus:border-[var(--huis-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--huis-accent)]";

  const hairRows: { part: keyof HairInput; label: string; hint: string }[] = [
    { part: "short", label: "Kort haar", hint: "heren, jongens" },
    { part: "long", label: "Halflang of lang haar", hint: "dames, meisjes" },
    { part: "color", label: "Kleuren of highlights", hint: "per keer" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <p className="rounded-xl bg-black/5 p-4 text-xs text-muted">
        Je huishouden wordt bewaard, zodat jullie het één keer invullen. Waar een post in Vast budget bij een regel past
        (bijvoorbeeld &quot;Gas&quot; of &quot;Zorgverzekering&quot;), staat jouw bedrag er alvast bij. De bedragen
        hieronder zijn indicaties per maand, geen norm of advies.
      </p>

      <section className={`${card} flex flex-col gap-4`}>
        <h2 className="text-sm font-medium text-foreground">1. Wie wonen er?</h2>
        <Stepper label="Volwassenen" hint="18 jaar en ouder" value={household.adults} onChange={set("adults")} min={1} />
        <Stepper label="Tieners" hint="14 t/m 17 jaar" value={household.teens} onChange={set("teens")} />
        <Stepper label="Kinderen van 9 t/m 13" value={household.kids9to13} onChange={set("kids9to13")} />
        <Stepper label="Kinderen van 4 t/m 8" value={household.kids4to8} onChange={set("kids4to8")} />
        <Stepper label="Kinderen van 1 t/m 3" value={household.kids1to3} onChange={set("kids1to3")} />
        <Stepper
          label="Kinderen met een sport of club"
          hint="Voetbal, zwemmen, muziekles en dergelijke"
          value={Math.min(kidsWithClub, household.teens + household.kids9to13 + household.kids4to8)}
          onChange={setKidsWithClub}
          max={household.teens + household.kids9to13 + household.kids4to8}
        />
        <p className="text-xs text-muted">
          Huishouden van {persons} {persons === 1 ? "persoon" : "personen"}.{" "}
          {saveState === "saved" && "Bewaard, ook voor je partner."}
          {saveState === "failed" && "Bewaren is niet gelukt; je invoer blijft wel op dit scherm staan."}
        </p>
      </section>

      <section className={`${card} flex flex-col gap-5`}>
        <h2 className="text-sm font-medium text-foreground">2. Waar wonen jullie?</h2>
        <Choice<Tenure>
          label="Koop of huur"
          value={tenure}
          onChange={setTenure}
          options={[
            { value: "koop", label: "Koopwoning" },
            { value: "huur", label: "Huurwoning" },
          ]}
        />
        <Choice<HomeType>
          label="Soort woning"
          value={homeType}
          onChange={setHomeType}
          options={[
            { value: "appartement", label: "Appartement" },
            { value: "tussenwoning", label: "Tussenwoning" },
            { value: "hoekwoning", label: "Hoekwoning" },
            { value: "twee-onder-een-kap", label: "Twee-onder-een-kap" },
            { value: "vrijstaand", label: "Vrijstaand" },
          ]}
        />
        <Choice<BuildPeriod>
          label="Bouwjaar"
          value={buildPeriod}
          onChange={setBuildPeriod}
          options={[
            { value: "voor-1975", label: "Voor 1975" },
            { value: "1975-1991", label: "1975 – 1991" },
            { value: "1992-2005", label: "1992 – 2005" },
            { value: "2006-nu", label: "2006 of later" },
          ]}
        />
        <Choice<Heating>
          label="Verwarming"
          value={heating}
          onChange={setHeating}
          options={[
            { value: "gas", label: "Gas (cv-ketel)" },
            { value: "warmtepomp", label: "Warmtepomp, geen gas" },
          ]}
        />
        <Choice<UsageStyle>
          label="Hoe stoken en verbruiken jullie?"
          value={usage}
          onChange={setUsage}
          options={[
            { value: "zuinig", label: "Zuinig" },
            { value: "gemiddeld", label: "Gemiddeld" },
            { value: "ruim", label: "Ruim" },
          ]}
        />
      </section>

      <section className={`${card} flex flex-col gap-4`}>
        <h2 className="text-sm font-medium text-foreground">3. Naar de kapper</h2>
        <p className="text-xs text-muted">Vul in hoeveel mensen, wat een bezoek kost en hoe vaak. De prijzen zijn voorbeelden; pas ze aan naar jullie kapper.</p>
        {hairRows.map(({ part, label, hint }) => (
          <div key={part} className="flex flex-col gap-2 border-t border-border pt-3 first:border-0 first:pt-0">
            <Stepper label={label} hint={hint} value={hair[part].people} onChange={(v) => setHairPart(part, "people", v)} />
            {hair[part].people > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
                <label className="flex items-center gap-2">
                  Prijs per keer (€)
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={hair[part].price}
                    onChange={(e) => setHairPart(part, "price", Math.max(0, Number(e.target.value) || 0))}
                    className={numberInput}
                  />
                </label>
                <label className="flex items-center gap-2">
                  Elke
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={hair[part].weeks}
                    onChange={(e) => setHairPart(part, "weeks", Math.max(1, Number(e.target.value) || 1))}
                    className={numberInput}
                  />
                  weken
                </label>
              </div>
            )}
          </div>
        ))}
      </section>

      <section className={card}>
        <h2 className="text-sm font-medium text-foreground">Wat is realistisch per maand?</h2>
        <p className="mt-1 text-xs text-muted">
          De groene balk is de normale bandbreedte, het streepje is het gemiddelde. Vul rechts jouw eigen begroting in om
          te zien of die krap, realistisch of ruim is.
        </p>

        <ul className="mt-4 divide-y divide-border">
          {visible.map((row) => {
            const raw = mine[row.key];
            const value = raw === undefined || raw === "" ? null : Number(raw);
            const verdict = value !== null && Number.isFinite(value) ? judge(value, row.range) : null;
            return (
              <li key={row.key} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{row.label}</p>
                    <p className="text-xs text-muted">Bron: {row.source}</p>
                  </div>
                  <div className="ml-auto text-right">
                    <p className="text-lg font-semibold text-foreground">{formatCurrency(roundEuro(row.range.typical))}</p>
                    <p className="text-xs text-muted">
                      {formatCurrency(roundEuro(row.range.low))} – {formatCurrency(roundEuro(row.range.high))}
                    </p>
                  </div>
                </div>
                <RangeBar range={row.range} mine={value !== null && Number.isFinite(value) ? value : null} />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex flex-col gap-1 text-xs text-muted sm:flex-row sm:items-center sm:gap-2">
                    <span>Mijn begroting (€)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      value={raw ?? ""}
                      onChange={(e) => setMine((m) => ({ ...m, [row.key]: e.target.value }))}
                      className={numberInput}
                    />
                    {matches[row.key] && String(matches[row.key].amount) === raw && (
                      <span className="text-[11px]">uit Vast budget: {matches[row.key].names.join(", ")}</span>
                    )}
                  </label>
                  {verdict && (
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${VERDICT[verdict].className}`}>
                      {VERDICT[verdict].label}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-2 rounded-lg bg-black/5 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-foreground">Totaal van deze posten</p>
            <p className="text-xl font-semibold text-foreground">{formatCurrency(roundEuro(total.typical))}</p>
          </div>
          <p className="text-xs text-muted">
            Normaal tussen {formatCurrency(roundEuro(total.low))} en {formatCurrency(roundEuro(total.high))} per maand.
          </p>
          {filled > 0 && (
            <p className="mt-2 text-sm text-foreground">
              Jouw ingevulde bedragen samen: <span className="font-semibold">{formatCurrency(mineTotal)}</span>{" "}
              <span className="text-xs text-muted">({filled} van {visible.length} posten ingevuld)</span>
            </p>
          )}
        </div>
      </section>

      <section className={`${card} text-xs text-muted`}>
        <h2 className="mb-2 text-sm font-medium text-foreground">Waar komen de bedragen vandaan?</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Boodschappen:</strong> het Nibud-minimum voor gezonde voeding (naar Voedingscentrum), per persoon en
            met korting voor grotere huishoudens. &quot;Gemiddeld&quot; (+30%) en &quot;ruim&quot; (+60%) zijn eigen
            opslagen, omdat de meeste huishoudens meer uitgeven dan het minimum.
          </li>
          <li>
            <strong>Gas, stroom en water:</strong> gemiddeld verbruik per woningtype en huishoudgrootte met de tarieven van
            het Nibud (juni 2026). Het effect van het bouwjaar is afgeleid van ANWB/CBS-cijfers (nieuwere huizen
            verbruiken minder gas); de exacte percentages zijn een schatting. Zonnepanelen, vaste contracten en
            netbeheerkosten die afwijken zijn niet meegerekend.
          </li>
          <li>
            <strong>Zorgverzekering:</strong> gemiddelde basispremie 2026 (Keuze: € 159 per maand, van € 142 tot € 185) plus
            het eigen risico van € 385 per jaar, alleen voor volwassenen. Zorgtoeslag is niet afgetrokken.
          </li>
          <li>
            <strong>Drogist en kleding:</strong> schattingen zonder officiële bron, in lijn met Nibud-richtbedragen voor
            een gezin. <strong>Kapper:</strong> berekend uit wat jij invult.
          </li>
          <li>
            <strong>Gemeentelijke lasten:</strong> het landelijk gemiddelde van COELO (Atlas van de lokale lasten 2026) voor
            OZB, afvalstoffenheffing en rioolheffing: € 1.095 per jaar voor een gezin in een koopwoning, € 500 in een
            huurwoning (alleenstaand € 1.000 en € 391). Per gemeente verschilt het veel, dus kijk ook op je aanslag.
            Waterschapsbelasting zit er niet in.
          </li>
          <li>
            <strong>Internet, mobiel, streaming, verzekeringen, school en sport:</strong> schattingen op basis van
            gemiddelden van Keuze, Pricewise en vergelijkingssites, zonder officiële bron. Ze geven richting, geen norm.
          </li>
          <li>
            Niet meegenomen: huur of hypotheek, kinderopvang, auto en openbaar vervoer, huisdieren, vakantie en
            onderhoud van het huis.
          </li>
        </ul>
      </section>
    </div>
  );
}
