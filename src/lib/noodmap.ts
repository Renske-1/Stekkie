// De Noodmap: alles wat je partner, kinderen of een vertrouwd persoon moet weten als jij er even niet bent.
// De hoofdstukken en velden staan hier als gegevens; de pagina's en het opslaan werken daar generiek op.
// Wachtwoorden en pincodes horen er bewust niet in: alleen waar die veilig staan.

export type FieldType = "text" | "longtext" | "date" | "phone" | "email" | "select" | "checkbox";

export type Field = {
  key: string;
  label: string;
  type?: FieldType;
  options?: string[];
  /** Versleuteld opgeslagen en standaard verborgen op het scherm. */
  secret?: boolean;
  placeholder?: string;
  /** Over de volle breedte van het formulier. */
  wide?: boolean;
  /** Alleen tonen als een ander veld een van deze waarden heeft (bijv. alleen bij "Kind"). */
  showWhen?: { key: string; values: string[] };
};

export type Block = {
  id: string;
  title?: string;
  intro?: string;
  /** "records" = een lijstje met meerdere regels; "single" = één formulier. */
  kind: "records" | "single";
  fields: Field[];
  /** Welke velden samen de titel van een regel vormen. */
  titleKeys?: string[];
  addLabel?: string;
  emptyText?: string;
  /** Snel toevoegen met een voorgestelde waarde voor het eerste veld (bijv. "Paspoort"). */
  suggestions?: string[];
};

export type Chapter = {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  icon: string;
  intro: string;
  tip?: string;
  blocks: Block[];
};

const PERSON_KINDS = ["Ik", "Partner", "Kind", "Anders"];
const FOR_WHOM = { key: "voor_wie", label: "Voor wie?", placeholder: "Bijv. mijzelf, partner, Emma" } as const;
const text = (key: string, label: string, extra: Partial<Field> = {}): Field => ({ key, label, ...extra });
const long = (key: string, label: string, extra: Partial<Field> = {}): Field => ({ key, label, type: "longtext", wide: true, ...extra });
const phone = (key: string, label = "Telefoonnummer", extra: Partial<Field> = {}): Field => ({ key, label, type: "phone", ...extra });

export const CHAPTERS: Chapter[] = [
  {
    id: "personen",
    number: 1,
    title: "Over jullie",
    subtitle: "Basisgegevens van jou, je partner en de kinderen",
    icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-4 3.6-6 8-6s8 2 8 6",
    intro: "Zo hoeft niemand te zoeken naar adressen, geboortedata of wie de huisarts is. Maak per persoon een kaart.",
    tip: "Het BSN is optioneel en wordt versleuteld bewaard. Schrijf geen wachtwoorden of pincodes op.",
    blocks: [
      {
        id: "personen",
        kind: "records",
        addLabel: "Persoon toevoegen",
        emptyText: "Nog niemand toegevoegd. Begin met jezelf.",
        titleKeys: ["naam", "type"],
        fields: [
          { key: "type", label: "Wie is dit?", type: "select", options: PERSON_KINDS },
          text("naam", "Volledige naam"),
          text("roepnaam", "Roepnaam"),
          { key: "geboortedatum", label: "Geboortedatum", type: "date" },
          text("geboorteplaats", "Geboorteplaats"),
          text("bsn", "BSN (optioneel)", { secret: true }),
          text("adres", "Adres"),
          text("woonplaats", "Postcode en woonplaats"),
          phone("telefoon"),
          { key: "email", label: "E-mailadres", type: "email" },
          { key: "burgerlijke_staat", label: "Burgerlijke staat", showWhen: { key: "type", values: ["Ik", "Partner"] } },
          text("school", "School of opvang", { showWhen: { key: "type", values: ["Kind"] } }),
          text("huisarts", "Huisarts"),
          text("zorgverzekering", "Zorgverzekering"),
          long("bijzonderheden", "Belangrijke bijzonderheden"),
        ],
      },
    ],
  },
  {
    id: "contacten",
    number: 2,
    title: "Noodcontacten",
    subtitle: "Wie moet er gebeld worden, en wie kan helpen?",
    icon: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
    intro: "Zet de mensen erin die in een noodsituatie als eerste gebeld moeten worden en wie praktisch kan helpen.",
    tip: "Spreek met je belangrijkste contactpersoon af dat die in de noodmap staat en vertel waar de noodmap is.",
    blocks: [
      {
        id: "contacten",
        title: "Wie bellen we?",
        kind: "records",
        addLabel: "Contactpersoon toevoegen",
        emptyText: "Nog geen contactpersonen.",
        titleKeys: ["naam"],
        fields: [
          text("naam", "Naam"),
          text("relatie", "Relatie"),
          phone("telefoon"),
          { key: "eerste", label: "Als eerste bellen", type: "checkbox" },
        ],
      },
      {
        id: "contacten-extra",
        title: "Praktisch",
        kind: "single",
        fields: [
          long("sleutel", "Wie heeft een sleutel van de woning?"),
          long("kent_gezin", "Wie kent ons gezin en onze situatie goed?"),
          long("helpt", "Wie kan praktisch helpen bij een noodsituatie?"),
        ],
      },
    ],
  },
  {
    id: "documenten",
    number: 3,
    title: "Belangrijke documenten",
    subtitle: "Van wie zijn ze en waar liggen ze?",
    icon: "M3 6h6l2 2h10v11H3z",
    intro: "Noteer vooral waar een document ligt of digitaal staat. Je hoeft niets over te typen.",
    tip: "Handig: upload de documenten zelf bij Documenten in het menu en noteer hier alleen de vindplaats.",
    blocks: [
      {
        id: "documenten",
        kind: "records",
        addLabel: "Document toevoegen",
        emptyText: "Nog geen documenten genoteerd.",
        titleKeys: ["document"],
        suggestions: [
          "Paspoort of identiteitskaart",
          "Rijbewijs",
          "Geboorteakte",
          "Huwelijks- of partnerschapsakte",
          "Samenlevingscontract",
          "Huwelijkse voorwaarden",
          "Testament",
          "Levenstestament",
          "Volmacht",
          "Eigendomsdocumenten woning",
          "Gezags- of voogdijdocumenten",
        ],
        fields: [text("document", "Document"), text("van_wie", "Van wie?"), text("locatie", "Waar ligt of staat het?", { wide: true })],
      },
    ],
  },
  {
    id: "geld",
    number: 4,
    title: "Geld en huishouden",
    subtitle: "Rekeningen, inkomsten, vaste lasten en leningen",
    icon: "M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18",
    intro: "Een overzicht van wat er binnenkomt, wat er uitgaat en bij wie. Bedragen invullen is helemaal vrijblijvend.",
    tip: "Noteer geen pincodes of bankwachtwoorden. Schrijf alleen waar de veilige toegang geregeld is, bijvoorbeeld in een wachtwoordmanager.",
    blocks: [
      {
        id: "rekeningen",
        title: "Bank- en spaarrekeningen",
        kind: "records",
        addLabel: "Rekening toevoegen",
        emptyText: "Nog geen rekeningen.",
        titleKeys: ["bank", "soort"],
        fields: [
          text("bank", "Bank of instelling"),
          text("soort", "Soort rekening"),
          text("op_naam", "Op naam van"),
          text("iban", "IBAN of rekeningnummer", { secret: true }),
        ],
      },
      {
        id: "inkomen",
        title: "Inkomen",
        kind: "records",
        addLabel: "Inkomstenbron toevoegen",
        emptyText: "Nog geen inkomstenbronnen.",
        titleKeys: ["soort"],
        suggestions: ["Salaris of werkgever", "Pensioen", "AOW", "Uitkering", "Alimentatie", "Toeslagen", "Inkomsten uit onderneming"],
        fields: [text("soort", "Soort inkomen"), text("organisatie", "Organisatie of werkgever"), text("rekening", "Op welke rekening"), text("contact", "Contactgegevens")],
      },
      {
        id: "woonlasten",
        title: "Wonen en vaste lasten",
        kind: "records",
        addLabel: "Vaste last toevoegen",
        emptyText: "Nog geen vaste lasten.",
        titleKeys: ["onderdeel"],
        suggestions: ["Hypotheek of huur", "Energie", "Water", "Gemeentelijke belastingen", "Waterschapsbelasting", "Kinderopvang", "Servicekosten of VvE"],
        fields: [text("onderdeel", "Onderdeel"), text("leverancier", "Organisatie of leverancier"), text("bedrag", "Maandbedrag"), text("rekening", "Van welke rekening")],
      },
      {
        id: "leningen",
        title: "Leningen en schulden",
        intro: "Betaal bij een overlijden niet zomaar rekeningen uit een nalatenschap. Vraag bij twijfel advies aan een notaris of juridisch specialist.",
        kind: "records",
        addLabel: "Lening toevoegen",
        emptyText: "Geen leningen of schulden genoteerd.",
        titleKeys: ["soort"],
        suggestions: ["Hypotheek", "Persoonlijke lening", "Studieschuld", "Creditcard", "Private lening", "Betalingsregeling"],
        fields: [text("soort", "Soort lening of schuld"), text("bij_wie", "Bij wie"), text("op_naam", "Op naam van"), text("openstaand", "Openstaand bedrag")],
      },
      {
        id: "belastingen",
        title: "Belastingen en toeslagen",
        kind: "single",
        fields: [
          { key: "zorgtoeslag", label: "Zorgtoeslag", type: "checkbox" },
          { key: "huurtoeslag", label: "Huurtoeslag", type: "checkbox" },
          { key: "kinderopvangtoeslag", label: "Kinderopvangtoeslag", type: "checkbox" },
          { key: "kindgebonden_budget", label: "Kindgebonden budget", type: "checkbox" },
          text("andere_toeslag", "Andere toeslag"),
          text("geregeld_door", "Mijn belastingzaken worden geregeld door"),
          text("adviseur", "Boekhouder of belastingadviseur"),
          { key: "adviseur_contact", label: "Telefoonnummer of e-mailadres", type: "text" },
          long("administratie", "Waar wordt de belastingadministratie bewaard?"),
        ],
      },
      {
        id: "geld-extra",
        title: "Veilige toegang",
        kind: "single",
        fields: [long("veilige_toegang", "Waar is veilige toegang tot bankzaken geregeld?"), long("opmerkingen", "Belangrijke opmerkingen"), long("contracten", "Waar liggen de documenten of contracten?")],
      },
    ],
  },
  {
    id: "verzekeringen",
    number: 5,
    title: "Verzekeringen en abonnementen",
    subtitle: "Wat loopt er, bij wie, en hoe zeg je het op?",
    icon: "M3 12a9 9 0 0 1 18 0zM12 12v6a2 2 0 0 0 4 0",
    intro: "Juist digitale abonnementen en automatische incasso's worden in een lastige tijd snel vergeten.",
    tip: "Noteer waar de polis of het contract ligt. Schrijf geen inlogcodes op.",
    blocks: [
      {
        id: "verzekeringen",
        title: "Verzekeringen",
        kind: "records",
        addLabel: "Verzekering toevoegen",
        emptyText: "Nog geen verzekeringen.",
        titleKeys: ["soort", "verzekeraar"],
        suggestions: [
          "Zorgverzekering",
          "Inboedelverzekering",
          "Opstalverzekering",
          "Aansprakelijkheidsverzekering",
          "Rechtsbijstandverzekering",
          "Autoverzekering",
          "Overlijdensrisicoverzekering",
          "Uitvaartverzekering",
          "Reisverzekering",
          "Huisdierenverzekering",
        ],
        fields: [
          text("soort", "Soort verzekering"),
          text("verzekeraar", "Verzekeraar"),
          text("polisnummer", "Polisnummer"),
          text("op_naam", "Op naam van"),
          text("locatie", "Waar ligt of staat de polis?", { wide: true }),
        ],
      },
      {
        id: "abonnementen",
        title: "Abonnementen en lidmaatschappen",
        kind: "records",
        addLabel: "Abonnement toevoegen",
        emptyText: "Nog geen abonnementen.",
        titleKeys: ["dienst", "aanbieder"],
        suggestions: ["Internet en tv", "Mobiele telefonie", "Streamingdiensten", "Muziek", "Krant of tijdschrift", "Sportschool", "Software of apps", "Cloudopslag", "Donaties of lidmaatschappen"],
        fields: [
          text("dienst", "Abonnement of dienst"),
          text("aanbieder", "Aanbieder"),
          text("frequentie", "Hoe vaak betaald"),
          text("rekening", "Van welke rekening"),
          long("opzeggen", "Opzeggen of informatie"),
        ],
      },
      {
        id: "verzekeringen-extra",
        kind: "single",
        fields: [long("contactgegevens", "Belangrijke contactgegevens"), long("opmerkingen", "Belangrijke opmerkingen"), long("contracten", "Waar staan de contracten of bevestigingen?")],
      },
    ],
  },
  {
    id: "gezondheid",
    number: 6,
    title: "Gezondheid en zorg",
    subtitle: "Zorgverleners, medicatie en medische wensen",
    icon: "M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1z",
    intro: "Zo weten naasten en zorgverleners snel wat belangrijk is. Medische gegevens worden versleuteld bewaard.",
    tip: "Schrijf alleen op wat echt belangrijk is voor zorg, veiligheid of overzicht. Werk medicatie bij als die verandert.",
    blocks: [
      {
        id: "zorgverleners",
        title: "Zorgverleners",
        kind: "records",
        addLabel: "Zorgverlener toevoegen",
        emptyText: "Nog geen zorgverleners.",
        titleKeys: ["soort", "naam"],
        suggestions: ["Huisarts", "Apotheek", "Tandarts", "Ziekenhuis of specialist", "Medisch contactpersoon"],
        fields: [text("soort", "Soort"), text("naam", "Naam of praktijk"), phone("telefoon"), text("voor_wie", "Voor wie?"), text("opmerking", "Opmerking", { wide: true })],
      },
      {
        id: "medicatie",
        title: "Medicatie",
        kind: "records",
        addLabel: "Medicijn toevoegen",
        emptyText: "Geen medicatie genoteerd.",
        titleKeys: ["medicijn", "voor_wie"],
        fields: [
          { ...FOR_WHOM, secret: false },
          text("medicijn", "Medicijn", { secret: true }),
          text("dosering", "Dosering", { secret: true }),
          text("waarvoor", "Waarvoor", { secret: true }),
          text("wanneer", "Wanneer of hoe gebruiken", { secret: true }),
        ],
      },
      {
        id: "medisch",
        title: "Medische informatie",
        kind: "records",
        addLabel: "Medische gegevens toevoegen",
        emptyText: "Nog niets ingevuld.",
        titleKeys: ["voor_wie"],
        fields: [
          { ...FOR_WHOM },
          long("allergieen", "Allergieën", { secret: true }),
          long("intoleranties", "Intoleranties", { secret: true }),
          long("diagnoses", "Diagnoses of aandoeningen", { secret: true }),
          long("operaties", "Eerdere operaties of behandelingen", { secret: true }),
          long("hulpmiddelen", "Hulpmiddelen (bril, gehoorapparaat, rollator)", { secret: true }),
          text("bloedgroep", "Bloedgroep (optioneel)", { secret: true }),
          long("aandachtspunten", "Aandachtspunten voor zorgverleners", { secret: true }),
        ],
      },
      {
        id: "medische-wensen",
        title: "Medische wensen",
        intro: "Bij medische keuzes of officiële verklaringen is het belangrijk documenten actueel te houden en zo nodig advies in te winnen.",
        kind: "records",
        addLabel: "Wensen toevoegen",
        emptyText: "Nog geen medische wensen vastgelegd.",
        titleKeys: ["voor_wie"],
        fields: [
          { ...FOR_WHOM },
          { key: "reanimatie", label: "Reanimatiewens", type: "select", options: ["Ja", "Nee", "Nog niet bepaald"], secret: true },
          { key: "donor", label: "Donorregistratie", type: "select", options: ["Ja", "Nee", "Nog niet bepaald"], secret: true },
          { key: "wilsverklaring", label: "Wilsverklaring aanwezig?", type: "select", options: ["Ja", "Nee"], secret: true },
          text("document_locatie", "Waar ligt dit document?", { wide: true, secret: true }),
          text("contactpersoon", "Contactpersoon bij medische beslissingen", { secret: true }),
          phone("contact_telefoon", "Telefoonnummer contactpersoon", { secret: true }),
          long("overig", "Overige wensen of aandachtspunten", { secret: true }),
        ],
      },
    ],
  },
  {
    id: "kinderen-huisdieren",
    number: 7,
    title: "Kinderen en huisdieren",
    subtitle: "Zorg en dagelijkse opvang als jij er niet bent",
    icon: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M17 11a2.5 2.5 0 1 0 0-5M17.5 15c2.2.3 3.5 1.8 3.5 5",
    intro: "Noteer wat anderen moeten weten om voor de kinderen en dieren te kunnen zorgen.",
    tip: "Noteer alleen wat echt nodig is voor dagelijkse zorg, veiligheid en praktische opvang.",
    blocks: [
      {
        id: "kinderen",
        title: "Kinderen",
        kind: "records",
        addLabel: "Kind toevoegen",
        emptyText: "Nog geen kinderen toegevoegd.",
        titleKeys: ["naam"],
        fields: [
          text("naam", "Naam"),
          text("school", "School of opvang"),
          text("school_contact", "Contactpersoon school of opvang"),
          phone("school_telefoon", "Telefoonnummer school of opvang"),
          long("routines", "Belangrijke routines of afspraken"),
          long("allergie_medicatie", "Allergieën en medicatie", { secret: true }),
          text("verzorger", "Wie kan voor het kind zorgen?"),
          phone("verzorger_telefoon", "Telefoonnummer"),
        ],
      },
      {
        id: "huisdieren",
        title: "Huisdieren",
        kind: "records",
        addLabel: "Huisdier toevoegen",
        emptyText: "Geen huisdieren toegevoegd.",
        titleKeys: ["naam", "soort"],
        fields: [
          text("naam", "Naam"),
          text("soort", "Soort dier"),
          text("dierenarts", "Dierenarts"),
          phone("dierenarts_telefoon", "Telefoonnummer dierenarts"),
          long("voeding", "Voeding en verzorging"),
          long("medicatie", "Medicatie of bijzonderheden"),
          text("verzorger", "Wie kan voor het dier zorgen?"),
          phone("verzorger_telefoon", "Telefoonnummer"),
        ],
      },
    ],
  },
  {
    id: "digitaal",
    number: 8,
    title: "Digitale zaken",
    subtitle: "Online accounts, opslag en veilige toegang",
    icon: "M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.5 4 4 0 0 1 17 18z",
    intro: "Wat er online loopt en waar de veilige toegang is geregeld, zodat dat later niet opgespoord hoeft te worden.",
    tip: "Schrijf geen wachtwoorden op. Noteer waar veilige toegang is, bijvoorbeeld in een wachtwoordmanager, met herstelcodes of op een veilige plek.",
    blocks: [
      {
        id: "accounts",
        title: "Belangrijke online accounts",
        kind: "records",
        addLabel: "Account toevoegen",
        emptyText: "Nog geen accounts.",
        titleKeys: ["dienst"],
        fields: [text("dienst", "Account of dienst"), text("gebruikersnaam", "Gebruikersnaam of e-mailadres"), text("toegang", "Waar is toegang veilig geregeld?", { wide: true }), long("bijzonderheden", "Bijzonderheden")],
      },
      {
        id: "digitale-bezittingen",
        title: "Digitale bezittingen en opslag",
        kind: "single",
        fields: [
          long("cloud", "Cloudopslag en foto's"),
          long("documenten_digitaal", "Belangrijke documenten digitaal"),
          long("websites", "Websites en domeinnamen"),
          long("crypto", "Crypto en digitale tegoeden"),
          long("herstelcodes", "Waar zijn herstelcodes en tweestapsverificatie veilig opgeslagen?"),
        ],
      },
      {
        id: "digitaal-vertrouwen",
        title: "Vertrouwenspersoon voor digitale zaken",
        kind: "single",
        fields: [text("naam", "Naam"), text("relatie", "Relatie"), phone("telefoon"), { key: "email", label: "E-mailadres", type: "email" }],
      },
    ],
  },
  {
    id: "wensen",
    number: 9,
    title: "Wensen en boodschappen",
    subtitle: "Wat je belangrijk vindt om mee te geven",
    icon: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
    intro: "Persoonlijke wensen en gedachten voor je dierbaren. Een paar woorden zijn al waardevol; het hoeft niet perfect.",
    blocks: [
      {
        id: "wensen",
        kind: "records",
        addLabel: "Wensen toevoegen",
        emptyText: "Nog niets ingevuld.",
        titleKeys: ["voor_wie"],
        fields: [
          { ...FOR_WHOM },
          long("uitvaart", "Uitvaart of afscheid", { secret: true }),
          text("begrafenis", "Begrafenis of crematie", { secret: true }),
          long("muziek", "Muziek of liederen", { secret: true }),
          long("bloemen", "Bloemen en sfeer", { secret: true }),
          text("sprekers", "Wie mag er spreken?", { secret: true }),
          long("overige_wensen", "Overige wensen", { secret: true }),
          long("boodschap", "Laatste boodschap voor mijn dierbaren", { secret: true }),
          long("waarden", "Belangrijke waarden of levenslessen", { secret: true }),
          long("bedanken", "Mensen die ik wil bedanken", { secret: true }),
          long("onthouden", "Dingen die ik hoop dat mijn dierbaren onthouden", { secret: true }),
        ],
      },
    ],
  },
  {
    id: "controle",
    number: 10,
    title: "Jaarlijkse controle",
    subtitle: "Houd de noodmap actueel",
    icon: "M5 12l5 5L20 7",
    intro: "Controleer de noodmap één keer per jaar en na een grote verandering. Stekkie herinnert je aan de volgende datum.",
    blocks: [
      {
        id: "controle",
        kind: "single",
        fields: [
          { key: "laatste_controle", label: "Datum laatste controle", type: "date" },
          long("aangepast", "Wat is aangepast?"),
          long("bij_te_werken", "Welke gegevens moeten nog worden bijgewerkt?"),
          { key: "volgende_controle", label: "Volgende controledatum", type: "date" },
          { key: "c_persoonlijk", label: "Persoonlijke gegevens gecontroleerd", type: "checkbox" },
          { key: "c_contacten", label: "Noodcontacten gecontroleerd", type: "checkbox" },
          { key: "c_documenten", label: "Documenten en bewaarplekken gecontroleerd", type: "checkbox" },
          { key: "c_geld", label: "Rekeningen en inkomsten gecontroleerd", type: "checkbox" },
          { key: "c_verzekeringen", label: "Verzekeringen en abonnementen gecontroleerd", type: "checkbox" },
          { key: "c_medisch", label: "Medische informatie en medicatie bijgewerkt", type: "checkbox" },
          { key: "c_kinderen", label: "Gegevens kinderen en huisdieren gecontroleerd", type: "checkbox" },
          { key: "c_digitaal", label: "Digitale accounts en veilige toegang gecontroleerd", type: "checkbox" },
          { key: "c_wensen", label: "Mijn wensen nog eens doorgelezen", type: "checkbox" },
        ],
      },
    ],
  },
  {
    id: "notities",
    number: 11,
    title: "Notities",
    subtitle: "Alles wat nergens anders past",
    icon: "M4 4h12l4 4v12H4zM8 12h8M8 16h5",
    intro: "Ruimte voor afspraken, herinneringen en bijzonderheden die later van pas kunnen komen.",
    blocks: [{ id: "notities", kind: "single", fields: [long("tekst", "Notities")] }],
  },
];

export const CHAPTER_IDS = CHAPTERS.map((c) => c.id);

/** Voor iemand die in een noodsituatie vooral praktisch moet kunnen helpen. */
export const PRACTICAL_CHAPTERS = ["contacten", "gezondheid", "kinderen-huisdieren"];

export function getChapter(id: string) {
  return CHAPTERS.find((c) => c.id === id) ?? null;
}

export function getBlock(blockId: string) {
  for (const chapter of CHAPTERS) {
    const block = chapter.blocks.find((b) => b.id === blockId);
    if (block) return { chapter, block };
  }
  return null;
}

/** De velden die bij de ingevulde waarden getoond worden (sommige velden horen bij één soort persoon). */
export function visibleFields(block: Block, values: Record<string, string>): Field[] {
  return block.fields.filter((f) => !f.showWhen || f.showWhen.values.includes(values[f.showWhen.key] ?? ""));
}

export function hasContent(values: Record<string, string>) {
  return Object.values(values).some((v) => v.trim() !== "");
}

const LIMITS: Record<FieldType, number> = { text: 200, longtext: 2000, date: 10, phone: 40, email: 120, select: 60, checkbox: 3 };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PHONE = /^[0-9+()\-\s./]*$/;

/**
 * Controleert wat een formulier opstuurt tegen de definitie: alleen bekende (en zichtbare) velden, op lengte
 * en type. Geeft de schone waarden terug, of gooit een nette Nederlandse foutmelding.
 */
export function sanitizeFields(block: Block, input: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const field of visibleFields(block, input)) {
    const type = field.type ?? "text";
    const value = String(input[field.key] ?? "").trim();
    if (value === "") continue;
    if (value.length > LIMITS[type]) throw new Error(`"${field.label}" is te lang.`);
    if (type === "date" && !DATE.test(value)) throw new Error(`Kies een geldige datum bij "${field.label}".`);
    if (type === "phone" && !PHONE.test(value)) throw new Error(`Vul een geldig telefoonnummer in bij "${field.label}".`);
    if (type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error(`Vul een geldig e-mailadres in bij "${field.label}".`);
    if (type === "select" && !(field.options ?? []).includes(value)) throw new Error(`Kies een waarde bij "${field.label}".`);
    if (type === "checkbox") {
      result[field.key] = value === "ja" || value === "on" ? "ja" : "";
      if (result[field.key] === "") delete result[field.key];
      continue;
    }
    result[field.key] = value;
  }
  return result;
}

export function secretKeys(block: Block) {
  return block.fields.filter((f) => f.secret).map((f) => f.key);
}

/** De titel van een ingevulde regel, bijvoorbeeld "Emma · Kind". */
export function recordTitle(block: Block, values: Record<string, string>, fallback = "Zonder titel") {
  const parts = (block.titleKeys ?? [])
    .map((k) => values[k]?.trim())
    .filter((v): v is string => Boolean(v) && !v!.startsWith("enc:"));
  return parts.length > 0 ? parts.join(" · ") : fallback;
}

export type BlockStatus = { total: number; filled: number };

/** Hoeveel onderdelen van een hoofdstuk al iets bevatten (tellen als een regel of formulier is ingevuld). */
export function chapterProgress(chapter: Chapter, items: { block: string; fields: Record<string, string> }[]): BlockStatus {
  const filled = chapter.blocks.filter((b) => items.some((i) => i.block === b.id && hasContent(i.fields))).length;
  return { total: chapter.blocks.length, filled };
}
