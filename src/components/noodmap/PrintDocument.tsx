import Image from "next/image";
import { Nunito } from "next/font/google";
import { formatDate } from "@/lib/format";
import { recordTitle, visibleFields, type Block, type Chapter, type Field } from "@/lib/noodmap";
import "./noodmapPrint.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", weight: ["600", "700", "800"], display: "swap" });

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

/** Een rij knusse huisjes met lichtgevende ramen en een paar bomen: het eigen beeldmerk van de map. */
function Skyline({ color, tint }: { color: string; tint: string }) {
  return (
    <svg className="nm-skyline" viewBox="0 0 172 42" fill="none" stroke={color} strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M0 41.6H172" />
      <g fill={tint}>
        <circle cx="31" cy="31" r="5.5" />
        <circle cx="94" cy="32" r="4.8" />
        <circle cx="157" cy="30" r="5.5" />
      </g>
      <path d="M31 36.5V41.4M94 36.8V41.4M157 35.5V41.4" />
      <g fill={tint}>
        <path d="M4 41.6V26Q4 25 4.8 24.3L14.6 15.5Q16 14.4 17.4 15.5L27.2 24.3Q28 25 28 26V41.6" />
        <path d="M37 41.6V21Q37 20 37.8 19.3L47.6 7Q49 5.6 50.4 7L60.2 19.3Q61 20 61 21V41.6" />
        <path d="M68 41.6V27Q68 26 68.8 25.3L76.8 18Q78 17 79.2 18L87.2 25.3Q88 26 88 27V41.6" />
        <path d="M100 41.6V19Q100 18 100.8 17.3L111.6 5Q113 3.6 114.4 5L125.2 17.3Q126 18 126 19V41.6" />
        <path d="M133 41.6V26Q133 25 133.8 24.3L141 17.5Q142 16.8 143 17.5L150.2 24.3Q151 25 151 26V41.6" />
      </g>
      <path d="M52 11V4.5H56V10M118 9V2.5H122V9" />
      <g fill="#f6c667" stroke="none">
        <rect x="9" y="26" width="5" height="5.5" rx="1.2" />
        <rect x="42" y="23" width="5" height="5.5" rx="1.2" />
        <rect x="53" y="23" width="5" height="5.5" rx="1.2" />
        <rect x="72" y="28.5" width="4.5" height="5" rx="1.1" />
        <rect x="105" y="21" width="5" height="5.5" rx="1.2" />
        <rect x="116" y="21" width="5" height="5.5" rx="1.2" />
        <rect x="137" y="27.5" width="4.5" height="5" rx="1.1" />
      </g>
      <g fill="#fff">
        <path d="M17 41.6V35.5Q17 33.5 19.5 33.5T22 35.5V41.6" />
        <path d="M47.5 41.6V35.5Q47.5 33.5 50 33.5T52.5 35.5V41.6" />
        <path d="M79.5 41.6V36.5Q79.5 34.8 81.5 34.8T83.5 36.5V41.6" />
        <path d="M109.5 41.6V34.5Q109.5 32.5 112 32.5T114.5 34.5V41.6" />
        <path d="M143.5 41.6V35.8Q143.5 34.2 145.3 34.2T147 35.8V41.6" />
      </g>
    </svg>
  );
}

/** Een handgetekende golf als onderstreping: zachter dan een rechte streep. */
function Wave({ color = "#149a5e", margin = "0" }: { color?: string; margin?: string }) {
  return (
    <svg className="nm-wave" style={{ margin }} width="26mm" height="3.2mm" viewBox="0 0 52 6.4" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d="M1.5 3.2Q7 -0.4 13 3.2T25 3.2T37 3.2T50.5 3.2" />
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
      <span className="nm-sun" style={{ top: "14mm", right: "14mm", width: "30mm", height: "30mm" }} />
      <span className="nm-sun" style={{ top: "30mm", right: "38mm", width: "10mm", height: "10mm", opacity: 0.35 }} />
      <div className="nm-page-inner">
        <Image src="/logo.png" alt="Stekkie" width={140} height={45} style={{ height: "11mm", width: "auto", borderRadius: "2.5mm", alignSelf: "flex-start" }} />
        <div style={{ marginTop: "52mm" }}>
          <span className="nm-tile" style={{ width: "22mm", height: "22mm", background: "#149a5e", color: "#fff" }}>
            <Icon path={HOUSE} size={34} stroke={1.6} />
          </span>
          <h1 className="nm-head-font" style={{ fontSize: "58pt", fontWeight: 800, lineHeight: 1, margin: "9mm 0 0", color: "#2a2f24", letterSpacing: "-0.02em" }}>
            Noodmap
          </h1>
          <Wave margin="7mm 0 6mm" />
          <p style={{ fontSize: "14pt", lineHeight: 1.4, color: "#4b5563", margin: 0, maxWidth: "110mm" }}>Alles wat de mensen van wie je houdt moeten weten, rustig bij elkaar op één plek.</p>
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
        <Wave margin="7mm 0 9mm" />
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
        <Wave margin="7mm 0 8mm" />
        <ol style={{ listStyle: "none", margin: 0, padding: 0, width: "125mm" }}>
          {chapters.map((c) => {
            const color = colorOf(c.id);
            return (
              <li key={c.id} style={{ display: "flex", alignItems: "center", gap: "5mm", padding: "2.4mm 0", borderBottom: "0.25mm solid #e5e0d8" }}>
                <span className="nm-tile nm-head-font" style={{ flex: "none", width: "8.5mm", height: "8.5mm", background: color.solid, color: "#fff", fontSize: "10pt" }}>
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
      <span className="nm-head-font" style={{ position: "absolute", top: "10mm", right: "18mm", fontSize: "86pt", fontWeight: 800, lineHeight: 1, color: color.tint, letterSpacing: "-0.02em" }}>
        {String(chapter.number).padStart(2, "0")}
      </span>
      <div className="nm-page-inner" style={{ paddingTop: "44mm" }}>
        <span className="nm-tile" style={{ width: "20mm", height: "20mm", background: color.tint, color: color.solid }}>
          <Icon path={chapter.icon} size={32} stroke={1.5} />
        </span>
        <p style={{ margin: "9mm 0 0", fontSize: "9pt", fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: color.solid }}>Hoofdstuk {chapter.number}</p>
        <h2 className="nm-head-font" style={{ fontSize: "32pt", fontWeight: 800, color: "#2a2f24", margin: "2mm 0 0", lineHeight: 1.08, maxWidth: "125mm", letterSpacing: "-0.01em" }}>
          {chapter.title}
        </h2>
        <p style={{ fontSize: "13pt", color: "#4b5563", margin: "4mm 0 0", maxWidth: "120mm" }}>{chapter.subtitle}</p>
        <Wave margin="7mm 0 7mm" color={color.solid} />
        <p style={{ margin: 0, maxWidth: "118mm", fontSize: "10.5pt", lineHeight: 1.7, color: "#374151" }}>{chapter.intro}</p>
        {chapter.tip && (
          <div className="nm-note" style={{ marginTop: "9mm" }}>
            <span className="nm-note-title">Een tip</span>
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
        <Wave margin="7mm 0 9mm" />
        <ul style={{ listStyle: "none", margin: 0, padding: 0, maxWidth: "120mm", display: "flex", flexDirection: "column", gap: "5mm" }}>
          {points.map((p) => (
            <li key={p} style={{ display: "flex", alignItems: "center", gap: "4mm", fontSize: "11pt", color: "#23291f" }}>
              <span className="nm-tile" style={{ flex: "none", width: "9mm", height: "9mm", background: "#149a5e", color: "#fff" }}>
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
    <div className={`nm-doc ${nunito.variable}`}>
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
              <span className="nm-num" style={{ background: colorOf(chapter.id).solid }}>
                {chapter.number}
              </span>
              <h2 className="nm-head-font">{chapter.title}</h2>
            </div>
            <Wave color={colorOf(chapter.id).solid} margin="0 0 7mm 12.5mm" />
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
