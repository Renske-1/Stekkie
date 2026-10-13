import Image from "next/image";
import { formatDate } from "@/lib/format";
import { recordTitle, visibleFields, type Block, type Chapter, type Field } from "@/lib/noodmap";
import "./noodmapPrint.css";

export type PrintItem = { block: string; fields: Record<string, string> };
export type PrintMode = "blanco" | "ingevuld";

// De kleuren van Stekkie, ook gebruikt in het menu van de app.
const COLORS = {
  accent: { solid: "#149a5e", tint: "#eaf6ef" },
  teal: { solid: "#2b6f66", tint: "#e7f1ef" },
  blue: { solid: "#2f6fb0", tint: "#e9f0f8" },
  gold: { solid: "#c98a3c", tint: "#fbf1e3" },
  plum: { solid: "#9c3f7a", tint: "#f6e9f1" },
} as const;

const CHAPTER_COLOR: Record<string, keyof typeof COLORS> = {
  personen: "accent",
  contacten: "plum",
  documenten: "blue",
  geld: "gold",
  verzekeringen: "teal",
  gezondheid: "accent",
  "kinderen-huisdieren": "gold",
  digitaal: "blue",
  wensen: "plum",
  controle: "teal",
  notities: "blue",
};

const colorOf = (chapterId: string) => COLORS[CHAPTER_COLOR[chapterId] ?? "accent"];

const HOUSE = "M4 11l8-7 8 7M6 10v9h5v-5h2v5h5v-9";
const CHECK = "M5 12l5 5L20 7";

function Icon({ path, size = 24, stroke = 1.7 }: { path: string; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/** Een rij huisjes, het eigen beeldmerk van de map: een buurtje waar je thuis bent. */
function Skyline({ color, tint }: { color: string; tint: string }) {
  return (
    <svg className="nm-skyline" viewBox="0 0 172 40" fill="none" stroke={color} strokeWidth="0.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M0 39.7H172" />
      <g fill={tint}>
        <path d="M4 39.7V24L16 14L28 24V39.7" />
        <path d="M32 39.7V20L47 7L62 20V39.7" />
        <path d="M66 39.7V26L77 17L88 26V39.7" />
        <path d="M92 39.7V18L108 4L124 18V39.7" />
        <path d="M128 39.7V25L139 16L150 25V39.7" />
        <path d="M154 39.7V22L164 13L172 20V39.7" />
      </g>
      <g fill="#fff">
        <path d="M13 39.7V31h6v8.7z" />
        <path d="M44 39.7V29h6v10.7z" />
        <rect x="37" y="23" width="5" height="5" />
        <rect x="52" y="23" width="5" height="5" />
        <path d="M74 39.7V32h6v7.7z" />
        <path d="M105 39.7V28h6v11.7z" />
        <rect x="97" y="22" width="5" height="5" />
        <rect x="114" y="22" width="5" height="5" />
        <path d="M136 39.7V31h6v8.7z" />
        <path d="M161 39.7V30h6v9.7z" />
      </g>
      <path d="M53 11V5h4v9M115 9V3h4v11" />
    </svg>
  );
}

const showValue = (field: Field, value: string) => {
  if (!value) return "";
  if (field.type === "date") return formatDate(value);
  if (field.type === "checkbox") return "Ja";
  return value;
};

// ---------------------------------------------------------------- velden

function FieldView({ field, value }: { field: Field; value: string }) {
  const type = field.type ?? "text";

  if (type === "checkbox") {
    return (
      <div className="nm-check">
        <span className={`nm-box ${value === "ja" ? "on" : ""}`} />
        {field.label}
      </div>
    );
  }

  const wide = field.wide || type === "longtext";
  return (
    <div className={`nm-field ${wide ? "wide" : ""}`}>
      <div className="nm-label">{field.label}</div>
      {type === "longtext" ? (
        value ? (
          <div className="nm-value nm-text">{value}</div>
        ) : (
          <>
            <div className="nm-value" />
            <div className="nm-value" />
            <div className="nm-value" />
          </>
        )
      ) : type === "select" ? (
        <div className="nm-choices">
          {(field.options ?? []).map((o) => (
            <span key={o}>
              <span className={`nm-box ${value === o ? "on" : ""}`} />
              {o}
            </span>
          ))}
        </div>
      ) : (
        <div className="nm-value">{showValue(field, value)}</div>
      )}
    </div>
  );
}

function valueFor(field: Field, fields: Record<string, string> | undefined, includeSecrets: boolean) {
  if (field.secret && !includeSecrets) return "";
  return fields?.[field.key] ?? "";
}

function FieldGrid({ fields, values, includeSecrets, blank }: { fields: Field[]; values?: Record<string, string>; includeSecrets: boolean; blank?: boolean }) {
  return (
    <div className="nm-fields">
      {fields.map((f) => (
        <FieldView
          key={f.key}
          field={blank && f.showWhen ? { ...f, label: `${f.label} (bij ${f.showWhen.values.join(" of ").toLowerCase()})` } : f}
          value={blank ? "" : valueFor(f, values, includeSecrets)}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- onderdelen

function BlockView({ block, items, mode, includeSecrets }: { block: Block; items: PrintItem[]; mode: PrintMode; includeSecrets: boolean }) {
  const own = mode === "blanco" ? [] : items.filter((i) => i.block === block.id);
  const header = (
    <>
      {block.title && <h3 className="nm-head-font">{block.title}</h3>}
      {block.intro && <p className="nm-intro">{block.intro}</p>}
    </>
  );

  // Notities: een hele pagina met lijnen.
  if (block.id === "notities") {
    const text = own[0]?.fields.tekst;
    return (
      <div className="nm-block nm-block-long">
        {text && <div className="nm-value nm-text">{text}</div>}
        {Array.from({ length: text ? 14 : 28 }, (_, i) => (
          <div key={i} className="nm-value" />
        ))}
      </div>
    );
  }

  if (block.kind === "single") {
    return (
      <div className="nm-block">
        {header}
        <FieldGrid fields={block.fields} values={own[0]?.fields} includeSecrets={includeSecrets} blank={mode === "blanco"} />
      </div>
    );
  }

  const tableOk = block.fields.length <= 5 && block.fields.every((f) => (f.type ?? "text") !== "longtext" && !f.showWhen);
  if (tableOk) {
    const blankRows = mode === "blanco" ? 8 : Math.max(3, 6 - own.length);
    return (
      <div className="nm-block nm-block-long">
        {header}
        <table className="nm-table">
          <thead>
            <tr>
              {block.fields.map((f) => (
                <th key={f.key}>{f.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {own.map((item, i) => (
              <tr key={i}>
                {block.fields.map((f) => (
                  <td key={f.key}>{showValue(f, valueFor(f, item.fields, includeSecrets))}</td>
                ))}
              </tr>
            ))}
            {Array.from({ length: blankRows }, (_, i) => (
              <tr key={`blank-${i}`}>
                {block.fields.map((f) => (
                  <td key={f.key} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const blankCards = mode === "blanco" ? (block.id === "personen" ? 3 : 2) : 1;
  // Een kaart met veel lange antwoorden past niet op één pagina: die mag over de bladzijde heen lopen.
  const tall = block.fields.filter((f) => f.type === "longtext").length >= 4;
  const cardClass = `nm-card ${tall ? "nm-card-tall" : ""}`;
  return (
    <div className="nm-block nm-block-long">
      {header}
      {own.map((item, i) => (
        <div key={i} className={cardClass}>
          <h4 className="nm-card-title nm-head-font">{recordTitle(block, item.fields, "")}</h4>
          <FieldGrid
            fields={visibleFields(block, item.fields).filter((f) => !(block.titleKeys ?? []).includes(f.key) || f.type === "select")}
            values={item.fields}
            includeSecrets={includeSecrets}
          />
        </div>
      ))}
      {Array.from({ length: blankCards }, (_, i) => (
        <div key={`blank-${i}`} className={cardClass}>
          <FieldGrid fields={block.fields} includeSecrets={includeSecrets} blank />
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- vellen

/** Omslag, voorwoord en tussenbladen: een zachte, afgeronde kaart binnen de marges van de pagina (zo blijft er ruimte om te ponsen). */
function FullPage({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="nm-full" aria-label={label}>
      <div className="nm-frame">{children}</div>
    </section>
  );
}

const eyebrow = { margin: 0, fontSize: "9pt", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "#2b6f66" } as const;

function Cover({ title, updated }: { title: string; updated: string }) {
  return (
    <FullPage label="Omslag">
      <Skyline color="#149a5e" tint="#eaf6ef" />
      <div className="nm-page-inner">
        <Image src="/logo.png" alt="Stekkie" width={140} height={45} style={{ height: "11mm", width: "auto", borderRadius: "1.5mm", alignSelf: "flex-start" }} />
        <div style={{ marginTop: "52mm" }}>
          <span className="nm-tile" style={{ width: "22mm", height: "22mm", background: "#149a5e", color: "#fff" }}>
            <Icon path={HOUSE} size={34} stroke={1.6} />
          </span>
          <h1 className="nm-head-font" style={{ fontSize: "58pt", fontWeight: 700, lineHeight: 1, margin: "9mm 0 0", color: "#23291f", letterSpacing: "-0.03em" }}>
            Noodmap
          </h1>
          <div className="nm-bar" style={{ margin: "7mm 0 6mm" }} />
          <p style={{ fontSize: "14pt", lineHeight: 1.4, color: "#4b5563", margin: 0, maxWidth: "110mm" }}>Alles wat je naasten moeten weten, bij elkaar op één plek.</p>
          <p style={{ marginTop: "12mm", fontSize: "10.5pt", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "#2b6f66" }}>{title}</p>
          <p style={{ margin: "1mm 0 0", fontSize: "9pt", color: "#6b7280" }}>Bijgewerkt op {updated}</p>
        </div>
      </div>
    </FullPage>
  );
}

function Foreword() {
  return (
    <FullPage label="Voorwoord">
      <Skyline color="#2b6f66" tint="#e7f1ef" />
      <div className="nm-page-inner" style={{ paddingTop: "34mm" }}>
        <p style={eyebrow}>Voorwoord</p>
        <h2 className="nm-head-font" style={{ fontSize: "30pt", lineHeight: 1.1, margin: "3mm 0 0", color: "#23291f", maxWidth: "130mm" }}>
          Zodat niemand hoeft te zoeken
        </h2>
        <div className="nm-bar" style={{ margin: "7mm 0 9mm" }} />
        <div style={{ maxWidth: "128mm", fontSize: "10.5pt", lineHeight: 1.75, color: "#374151" }}>
          <p style={{ margin: "0 0 5mm" }}>
            Er kan een dag komen waarop iemand anders iets voor je moet regelen of terugvinden: door ziekte, een ongeluk of een onverwachte reis. Dan
            is het fijn als alles waar die persoon naar op zoek is al klaarstaat.
          </p>
          <p style={{ margin: "0 0 5mm" }}>
            Je hoeft niet alles in één keer in te vullen. Begin met de noodcontacten en de plekken waar belangrijke papieren liggen, en vul later
            aan. Elk blad dat je invult, is er één.
          </p>
          <p style={{ margin: "0 0 5mm" }}>Bewaar de map op een vaste plek, vertel iemand die je vertrouwt waar hij ligt en loop hem één keer per jaar door.</p>
          <p style={{ margin: 0 }}>
            Zet geen wachtwoorden of pincodes in de map; noteer alleen waar die veilig bewaard worden. De map vervangt geen advies van een notaris,
            arts of financieel adviseur.
          </p>
        </div>
      </div>
    </FullPage>
  );
}

function Contents({ chapters }: { chapters: Chapter[] }) {
  return (
    <FullPage label="Inhoud">
      <Skyline color="#149a5e" tint="#eaf6ef" />
      <div className="nm-page-inner" style={{ paddingTop: "34mm" }}>
        <p style={eyebrow}>Wat staat erin</p>
        <h2 className="nm-head-font" style={{ fontSize: "30pt", lineHeight: 1.1, margin: "3mm 0 0", color: "#23291f" }}>
          Inhoud
        </h2>
        <div className="nm-bar" style={{ margin: "7mm 0 8mm" }} />
        <ol style={{ listStyle: "none", margin: 0, padding: 0, width: "125mm" }}>
          {chapters.map((c) => {
            const color = colorOf(c.id);
            return (
              <li key={c.id} style={{ display: "flex", alignItems: "center", gap: "5mm", padding: "2.4mm 0", borderBottom: "0.25mm solid #e5e0d8" }}>
                <span className="nm-tile nm-head-font" style={{ flex: "none", width: "8mm", height: "8mm", borderRadius: "2.2mm", background: color.solid, color: "#fff", fontSize: "10pt" }}>
                  {c.number}
                </span>
                <span style={{ fontSize: "11.5pt", fontWeight: 500, color: "#23291f" }}>{c.title}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </FullPage>
  );
}

function Divider({ chapter, tabTop }: { chapter: Chapter; tabTop: number }) {
  const color = colorOf(chapter.id);
  return (
    <FullPage label={`Hoofdstuk ${chapter.number}`}>
      <Skyline color={color.solid} tint={color.tint} />
      <div className="nm-tab" style={{ top: `${tabTop}mm`, background: color.solid }}>
        {chapter.number}
      </div>
      <span className="nm-head-font" style={{ position: "absolute", top: "10mm", right: "18mm", fontSize: "86pt", fontWeight: 800, lineHeight: 1, color: color.tint, letterSpacing: "-0.04em" }}>
        {String(chapter.number).padStart(2, "0")}
      </span>
      <div className="nm-page-inner" style={{ paddingTop: "44mm" }}>
        <span className="nm-tile" style={{ width: "20mm", height: "20mm", background: color.tint, color: color.solid }}>
          <Icon path={chapter.icon} size={32} stroke={1.5} />
        </span>
        <p style={{ margin: "9mm 0 0", fontSize: "9pt", fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: color.solid }}>Hoofdstuk {chapter.number}</p>
        <h2 className="nm-head-font" style={{ fontSize: "32pt", fontWeight: 700, color: "#23291f", margin: "2mm 0 0", lineHeight: 1.08, maxWidth: "125mm", letterSpacing: "-0.03em" }}>
          {chapter.title}
        </h2>
        <p style={{ fontSize: "13pt", color: "#4b5563", margin: "4mm 0 0", maxWidth: "120mm" }}>{chapter.subtitle}</p>
        <div className="nm-bar" style={{ margin: "7mm 0 7mm", background: color.solid }} />
        <p style={{ margin: 0, maxWidth: "118mm", fontSize: "10.5pt", lineHeight: 1.7, color: "#374151" }}>{chapter.intro}</p>
        {chapter.tip && (
          <div className="nm-note" style={{ marginTop: "9mm", borderLeftColor: color.solid }}>
            <span className="nm-note-title" style={{ color: color.solid }}>
              Tip
            </span>
            <span style={{ fontSize: "9.5pt", lineHeight: 1.6, color: "#374151" }}>{chapter.tip}</span>
          </div>
        )}
      </div>
    </FullPage>
  );
}

function Closing({ nextCheck }: { nextCheck?: string }) {
  const points = ["Bewaar de map op een vaste, veilige plek.", "Vertel iemand die je vertrouwt waar hij ligt.", "Loop hem één keer per jaar door, en na elke grote verandering."];
  return (
    <FullPage label="Afsluiting">
      <Skyline color="#2b6f66" tint="#e7f1ef" />
      <div className="nm-page-inner" style={{ paddingTop: "34mm" }}>
        <p style={eyebrow}>Als laatste</p>
        <h2 className="nm-head-font" style={{ fontSize: "30pt", lineHeight: 1.1, margin: "3mm 0 0", color: "#23291f" }}>
          Om te onthouden
        </h2>
        <div className="nm-bar" style={{ margin: "7mm 0 9mm" }} />
        <ul style={{ listStyle: "none", margin: 0, padding: 0, maxWidth: "120mm", display: "flex", flexDirection: "column", gap: "5mm" }}>
          {points.map((p) => (
            <li key={p} style={{ display: "flex", alignItems: "center", gap: "4mm", fontSize: "11pt", color: "#23291f" }}>
              <span className="nm-tile" style={{ flex: "none", width: "9mm", height: "9mm", borderRadius: "2.5mm", background: "#149a5e", color: "#fff" }}>
                <Icon path={CHECK} size={18} stroke={2.2} />
              </span>
              {p}
            </li>
          ))}
        </ul>
        <div className="nm-note" style={{ marginTop: "14mm" }}>
          <span className="nm-note-title">Volgende controle</span>
          <span style={{ fontSize: "11pt", color: "#23291f" }}>{nextCheck ? formatDate(nextCheck) : "______________________"}</span>
        </div>
        <p style={{ marginTop: "10mm", fontSize: "9pt", color: "#6b7280", maxWidth: "110mm" }}>
          Je hoeft niet alles vandaag in te vullen. Elk blad dat je invult, geeft de mensen om je heen meer houvast.
        </p>
      </div>
    </FullPage>
  );
}

// ---------------------------------------------------------------- het geheel

export default function NoodmapPrintDocument({
  chapters,
  items,
  mode,
  includeSecrets,
  title,
  updated,
  wholeMap = true,
}: {
  chapters: Chapter[];
  items: PrintItem[];
  mode: PrintMode;
  includeSecrets: boolean;
  title: string;
  updated: string;
  /** Alleen bij de hele map komen omslag, voorwoord, inhoud en afsluiting mee. */
  wholeMap?: boolean;
}) {
  const nextCheck = items.find((i) => i.block === "controle")?.fields.volgende_controle;

  return (
    <div className="nm-doc">
      {wholeMap && (
        <>
          <Cover title={title} updated={updated} />
          <Foreword />
          <Contents chapters={chapters} />
        </>
      )}
      {chapters.map((chapter, index) => (
        <div key={chapter.id} style={{ display: "contents" }}>
          <Divider chapter={chapter} tabTop={14 + index * 21} />
          <section className="nm-flow" aria-label={chapter.title}>
            <div className="nm-head">
              <span className="nm-num">Hoofdstuk {chapter.number}</span>
              <h2 className="nm-head-font">{chapter.title}</h2>
            </div>
            {chapter.blocks.map((block) => (
              <BlockView key={block.id} block={block} items={items} mode={mode} includeSecrets={includeSecrets} />
            ))}
            {mode === "ingevuld" && !includeSecrets && chapter.blocks.some((b) => b.fields.some((f) => f.secret)) && (
              <p className="nm-warn">Gevoelige gegevens zijn niet meegeprint. Vul ze zo nodig met de hand in of bewaar ze alleen in Stekkie.</p>
            )}
          </section>
        </div>
      ))}
      {wholeMap && <Closing nextCheck={mode === "ingevuld" ? nextCheck : undefined} />}
    </div>
  );
}
