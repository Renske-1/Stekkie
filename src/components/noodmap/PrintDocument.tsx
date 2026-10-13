import Image from "next/image";
import { Fraunces } from "next/font/google";
import { formatDate } from "@/lib/format";
import { recordTitle, visibleFields, type Block, type Chapter, type Field } from "@/lib/noodmap";
import "./noodmapPrint.css";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });

export type PrintItem = { block: string; fields: Record<string, string> };
export type PrintMode = "blanco" | "ingevuld";

const HEART = "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z";
const SHIELD = "M12 3l8 3v6c0 4.5-3.2 7.7-8 9-4.8-1.3-8-4.5-8-9V6z";

function Icon({ path, size = 24, stroke = 1.6 }: { path: string; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/** Een takje met blaadjes: het sierstukje van de map. */
function Sprig({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M32 58C32 42 33 26 32 8" />
      <path d="M32 46C23 46 17 40 16 31 26 31 32 37 32 46z" />
      <path d="M32 36C41 36 47 30 48 21 38 21 32 27 32 36z" />
      <path d="M32 26C25 26 20 21 19 14 27 14 32 19 32 26z" />
      <path d="M32 16C37 16 41 12 42 7 36 7 32 11 32 16z" />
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
      {block.title && <h3 className="nm-serif">{block.title}</h3>}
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
          <h4 className="nm-card-title nm-serif">{recordTitle(block, item.fields, "")}</h4>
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

function Cover({ title, subtitle, updated }: { title: string; subtitle?: string; updated: string }) {
  return (
    <FullPage label="Omslag">
      <svg className="nm-shape" style={{ left: 0, bottom: 0 }} width="150mm" height="110mm" viewBox="0 0 150 110" aria-hidden="true">
        <path d="M0 110V40C30 55 60 85 150 110z" fill="#e7ecdd" />
        <path d="M0 110V76C26 82 50 98 80 110z" fill="#d9e1cb" />
      </svg>
      <svg className="nm-shape" style={{ right: 0, bottom: 0 }} width="140mm" height="90mm" viewBox="0 0 140 90" aria-hidden="true">
        <path d="M140 90V10C110 30 70 70 20 90z" fill="#f3ead8" />
      </svg>
      <div className="nm-center" style={{ paddingBottom: "18mm" }}>
        <div className="nm-medallion">
          <Sprig size={58} />
        </div>
        <div className="nm-rule" style={{ marginTop: "10mm" }}>
          <Icon path={HEART} size={16} />
        </div>
        <h1 className="nm-serif" style={{ fontSize: "58pt", fontWeight: 400, margin: "6mm 0 0", color: "#23402f", lineHeight: 1 }}>
          Noodmap
        </h1>
        <p className="nm-serif" style={{ fontSize: "15pt", color: "#6b7566", fontStyle: "italic", margin: "5mm 0 0", maxWidth: "110mm" }}>
          Alles wat je naasten moeten weten, rustig bij elkaar.
        </p>
        <p style={{ marginTop: "12mm", fontSize: "11pt", letterSpacing: "0.12em", textTransform: "uppercase", color: "#8a9a78" }}>{title}</p>
        {subtitle && <p style={{ margin: "1mm 0 0", fontSize: "9pt", color: "#6b7566" }}>{subtitle}</p>}
        <Image src="/logo.png" alt="Stekkie" width={140} height={45} style={{ marginTop: "16mm", height: "10mm", width: "auto", borderRadius: "1.5mm" }} />
        <p style={{ margin: "3mm 0 0", fontSize: "8pt", color: "#8a9a78" }}>Bijgewerkt op {updated}</p>
      </div>
    </FullPage>
  );
}

function Foreword() {
  return (
    <FullPage label="Voorwoord">
      <div className="nm-center" style={{ justifyContent: "flex-start", paddingTop: "34mm" }}>
        <div className="nm-medallion" style={{ width: "20mm", height: "20mm" }}>
          <Sprig size={40} />
        </div>
        <h2 className="nm-serif" style={{ fontSize: "32pt", fontWeight: 400, color: "#23402f", margin: "9mm 0 0" }}>
          Voorwoord
        </h2>
        <div className="nm-rule" style={{ margin: "5mm 0 9mm" }}>
          <Icon path={HEART} size={15} />
        </div>
        <p className="nm-serif" style={{ fontSize: "15pt", lineHeight: 1.45, color: "#23402f", maxWidth: "120mm", margin: 0 }}>
          Een noodmap is geen map vol zorgen. Het is een cadeau aan de mensen van wie je houdt.
        </p>
        <div style={{ maxWidth: "128mm", marginTop: "12mm", textAlign: "left", fontSize: "10.5pt", lineHeight: 1.7, color: "#3a4235" }}>
          <p style={{ margin: "0 0 5mm" }}>
            Op een moment dat er van alles tegelijk gebeurt, wil niemand zoeken naar een telefoonnummer, een polisnummer of de plek waar een
            belangrijk document ligt. Daarom staat hier alles bij elkaar: rustig ingevuld, op een moment dat er niets aan de hand is.
          </p>
          <p style={{ margin: "0 0 5mm" }}>
            Vul in wat je wilt, in je eigen tempo. Een half ingevuld blad is al meer waard dan een leeg blad. Bewaar de map op een vaste, veilige
            plek en vertel een vertrouwd persoon waar die ligt. Loop de map één keer per jaar door.
          </p>
          <p style={{ margin: "0 0 5mm" }}>
            Schrijf geen wachtwoorden of pincodes in deze map; noteer alleen waar die veilig staan, bijvoorbeeld in een wachtwoordmanager. Deze
            map is geen juridisch, financieel of medisch advies. Raadpleeg bij twijfel een notaris, arts of adviseur.
          </p>
        </div>
        <p className="nm-serif" style={{ marginTop: "8mm", fontSize: "12pt", color: "#8a9a78", fontStyle: "italic" }}>
          Met zorg bewaard in Stekkie
        </p>
      </div>
    </FullPage>
  );
}

function Contents({ chapters }: { chapters: Chapter[] }) {
  return (
    <FullPage label="Inhoud">
      <div className="nm-center" style={{ justifyContent: "flex-start", paddingTop: "34mm" }}>
        <div className="nm-medallion" style={{ width: "20mm", height: "20mm" }}>
          <Sprig size={40} />
        </div>
        <h2 className="nm-serif" style={{ fontSize: "32pt", fontWeight: 400, color: "#23402f", margin: "9mm 0 0" }}>
          Inhoud
        </h2>
        <div className="nm-rule" style={{ margin: "5mm 0 10mm" }}>
          <Icon path={HEART} size={15} />
        </div>
        <ol style={{ listStyle: "none", margin: 0, padding: 0, width: "120mm", textAlign: "left" }}>
          {chapters.map((c) => (
            <li key={c.id} style={{ display: "flex", alignItems: "center", gap: "5mm", padding: "2.6mm 0", borderBottom: "0.25mm solid #e5dcc8" }}>
              <span
                className="nm-serif"
                style={{ flex: "none", width: "8mm", height: "8mm", borderRadius: "50%", background: "#8a9a78", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10pt" }}
              >
                {c.number}
              </span>
              <span style={{ fontSize: "11.5pt", color: "#23291f" }}>{c.title}</span>
            </li>
          ))}
        </ol>
      </div>
    </FullPage>
  );
}

function Divider({ chapter, tabTop }: { chapter: Chapter; tabTop: number }) {
  return (
    <FullPage label={`Hoofdstuk ${chapter.number}`}>
      <div className="nm-tab nm-serif" style={{ top: `${tabTop}mm` }}>
        {chapter.number}
      </div>
      <svg className="nm-shape" style={{ right: 0, bottom: 0 }} width="120mm" height="80mm" viewBox="0 0 120 80" aria-hidden="true">
        <path d="M120 80V8C95 26 60 62 18 80z" fill="#f3ead8" />
      </svg>
      <div className="nm-center" style={{ paddingBottom: "12mm" }}>
        <div className="nm-medallion" style={{ width: "30mm", height: "30mm" }}>
          <Icon path={chapter.icon} size={44} stroke={1.2} />
        </div>
        <p style={{ margin: "9mm 0 0", fontSize: "10pt", letterSpacing: "0.2em", textTransform: "uppercase", color: "#8a9a78" }}>Hoofdstuk {chapter.number}</p>
        <h2 className="nm-serif" style={{ fontSize: "34pt", fontWeight: 400, color: "#23402f", margin: "3mm 0 0", lineHeight: 1.1, maxWidth: "130mm" }}>
          {chapter.title}
        </h2>
        <div className="nm-rule" style={{ margin: "6mm 0 5mm" }}>
          <Icon path={HEART} size={15} />
        </div>
        <p className="nm-serif" style={{ fontSize: "13pt", color: "#6b7566", fontStyle: "italic", margin: 0, maxWidth: "120mm" }}>
          {chapter.subtitle}
        </p>
        <p style={{ margin: "9mm 0 0", maxWidth: "115mm", fontSize: "10pt", lineHeight: 1.65, color: "#3a4235" }}>{chapter.intro}</p>
        {chapter.tip && (
          <div className="nm-note" style={{ marginTop: "10mm" }}>
            <span className="nm-note-icon">
              <Icon path={SHIELD} size={20} />
            </span>
            <span style={{ fontSize: "9pt", lineHeight: 1.55, color: "#3a4235" }}>
              <span className="nm-serif" style={{ display: "block", fontSize: "11pt", color: "#23402f" }}>
                Goed om te weten
              </span>
              {chapter.tip}
            </span>
          </div>
        )}
      </div>
    </FullPage>
  );
}

function Closing({ nextCheck }: { nextCheck?: string }) {
  return (
    <FullPage label="Tot slot">
      <div className="nm-center">
        <div className="nm-medallion" style={{ width: "20mm", height: "20mm" }}>
          <Sprig size={40} />
        </div>
        <h2 className="nm-serif" style={{ fontSize: "30pt", fontWeight: 400, color: "#23402f", margin: "9mm 0 0" }}>
          Tot slot
        </h2>
        <div className="nm-rule" style={{ margin: "5mm 0 9mm" }}>
          <Icon path={HEART} size={15} />
        </div>
        <p className="nm-serif" style={{ fontSize: "14pt", lineHeight: 1.55, color: "#23402f", maxWidth: "115mm", margin: 0 }}>
          Je hoeft niet alles vandaag in te vullen. Met elk blad dat je invult, geef je jezelf en de mensen om je heen meer rust.
        </p>
        <p style={{ margin: "8mm 0 0", maxWidth: "110mm", fontSize: "10.5pt", lineHeight: 1.7, color: "#3a4235" }}>
          Bewaar deze map op een veilige plek en vertel een vertrouwd persoon waar die ligt. Bekijk hem een keer per jaar, en na elke grote
          verandering in je leven.
        </p>
        <div className="nm-note" style={{ marginTop: "12mm" }}>
          <span className="nm-note-icon">
            <Icon path={HEART} size={20} />
          </span>
          <span style={{ fontSize: "9pt", lineHeight: 1.7, color: "#3a4235" }}>
            <span className="nm-serif" style={{ display: "block", fontSize: "11pt", color: "#23402f" }}>
              Volgende controle
            </span>
            {nextCheck ? formatDate(nextCheck) : "______________________"}
          </span>
        </div>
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
  subtitle,
  updated,
  wholeMap = true,
}: {
  chapters: Chapter[];
  items: PrintItem[];
  mode: PrintMode;
  includeSecrets: boolean;
  title: string;
  subtitle?: string;
  updated: string;
  /** Alleen bij de hele map komen omslag, voorwoord, inhoud en afsluiting mee. */
  wholeMap?: boolean;
}) {
  const nextCheck = items.find((i) => i.block === "controle")?.fields.volgende_controle;

  return (
    <div className={`nm-doc ${fraunces.variable}`}>
      {wholeMap && (
        <>
          <Cover title={title} subtitle={subtitle} updated={updated} />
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
              <h2 className="nm-serif">{chapter.title}</h2>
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
