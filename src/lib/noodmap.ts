import { UserError } from "@/lib/userError";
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
    intro: "Adres, geboortedatum, huisarts: voor wie je moet helpen is het fijn dat dit al bij elkaar staat. Maak per persoon een kaart.",
    tip: "Het BSN vul je alleen in als je dat wilt; het wordt versleuteld bewaard. Wachtwoorden en pincodes horen hier niet.",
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
          long("bijzonderheden", "Overige aandachtspunten"),
        ],
      },
    ],
  },
  {
    id: "contacten",
    number: 2,
    title: "Noodcontacten",
    subtitle: "Wie bel je eerst, en wie kan er praktisch meehelpen?",
    icon: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
    intro: "Noteer de mensen die als eerste op de hoogte moeten zijn en degenen die kunnen inspringen.",
    tip: "Laat je eerste contactpersoon weten dat hij of zij hier staat, en waar de map te vinden is.",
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
          long("sleutel", "Wie heeft een reservesleutel van het huis?"),
          long("kent_gezin", "Wie kent onze situatie goed en kan uitleg geven?"),
          long("helpt", "Wie kan er direct praktisch bijspringen?"),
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
    intro: "Een lijst van documenten die iemand mogelijk nodig heeft, met de plek waar ze liggen of staan. Het origineel hoeft hier niet bij.",
    tip: "Handig: upload de documenten zelf bij Documenten in het menu en noteer hier alleen de vindplaats.",
    blocks: [
      {
        id: "documenten",
        kind: "records",
        addLabel: "Document toevoegen",
        emptyText: "Nog geen documenten genoteerd.",
        titleKeys: ["document"],
        suggestions: [
          "Identiteitsbewijs",
          "Rijbewijs",
          "Geboorteakte",
          "Trouw- of partnerschapsakte",
          "Samenlevingsovereenkomst",
          "Huwelijkse voorwaarden",
          "Testament",
          "Levenstestament",
          "Volmacht",
          "Koopakte of huurcontract",
          "Voogdij- of gezagsdocumenten",
        ],
        fields: [text("document", "Document"), text("van_wie", "Op naam van"), text("locatie", "Waar vind je het?", { wide: true })],
      },
    ],
  },
  {
    id: "geld",
    number: 4,
    title: "Geld en huishouden",
    subtitle: "Rekeningen, inkomsten, vaste lasten en leningen",
    icon: "M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18",
    intro: "Waar komt het geld vandaan, waar gaat het heen en bij welke organisatie? Bedragen zijn optioneel.",
    tip: "Pincodes en bankwachtwoorden schrijf je hier niet op. Een wachtwoordmanager of kluis is daarvoor de plek; noteer hier alleen welke.",
    blocks: [
      {
        id: "rekeningen",
        title: "Bank- en spaarrekeningen",
        kind: "records",
        addLabel: "Rekening toevoegen",
        emptyText: "Nog geen rekeningen.",
        titleKeys: ["bank", "soort"],
        fields: [
          text("bank", "Bank"),
          text("soort", "Type (betaal, spaar, ...)"),
          text("op_naam", "Tenaamstelling"),
          text("iban", "IBAN", { secret: true }),
        ],
      },
      {
        id: "inkomen",
        title: "Inkomen",
        kind: "records",
        addLabel: "Inkomstenbron toevoegen",
        emptyText: "Nog geen inkomstenbronnen.",
        titleKeys: ["soort"],
        suggestions: ["Loon of salaris", "Pensioen of AOW", "Uitkering", "Alimentatie", "Toeslagen", "Inkomsten uit eigen bedrijf", "Huur- of rente-inkomsten"],
        fields: [text("soort", "Bron"), text("organisatie", "Wie betaalt uit?"), text("rekening", "Komt binnen op rekening"), text("contact", "Contact")],
      },
      {
        id: "woonlasten",
        title: "Wonen en vaste lasten",
        kind: "records",
        addLabel: "Vaste last toevoegen",
        emptyText: "Nog geen vaste lasten.",
        titleKeys: ["onderdeel"],
        suggestions: ["Hypotheek of huur", "Gas en elektra", "Water", "Gemeentebelasting (OZB, afval)", "Waterschap", "Kinderopvang", "VvE of servicekosten", "Schoonmaak of tuinonderhoud"],
        fields: [text("onderdeel", "Post"), text("leverancier", "Leverancier"), text("bedrag", "Bedrag per maand"), text("rekening", "Wordt betaald van")],
      },
      {
        id: "leningen",
        title: "Leningen en schulden",
        intro: "Bij een overlijden is het verstandig eerst advies te vragen aan een notaris voordat er rekeningen uit de nalatenschap worden betaald.",
        kind: "records",
        addLabel: "Lening toevoegen",
        emptyText: "Geen leningen of schulden genoteerd.",
        titleKeys: ["soort"],
        suggestions: ["Hypotheek", "Persoonlijke lening", "Studielening (DUO)", "Creditcard of rood staan", "Lening van familie of vrienden", "Afbetalingsregeling"],
        fields: [text("soort", "Soort"), text("bij_wie", "Schuldeiser"), text("op_naam", "Tenaamstelling"), text("openstaand", "Nog te betalen")],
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
          text("geregeld_door", "Wie doet de belastingaangifte?"),
          text("adviseur", "Boekhouder of adviseur (indien van toepassing)"),
          { key: "adviseur_contact", label: "Contact van de adviseur", type: "text" },
          long("administratie", "Waar ligt de administratie?"),
        ],
      },
      {
        id: "geld-extra",
        title: "Veilige toegang",
        kind: "single",
        fields: [long("veilige_toegang", "Hoe komt iemand bij de bankzaken als het moet?"), long("opmerkingen", "Opmerkingen"), long("contracten", "Waar liggen contracten en stukken?")],
      },
    ],
  },
  {
    id: "verzekeringen",
    number: 5,
    title: "Verzekeringen en abonnementen",
    subtitle: "Wat loopt er, bij wie, en hoe zeg je het op?",
    icon: "M3 12a9 9 0 0 1 18 0zM12 12v6a2 2 0 0 0 4 0",
    intro: "Verzekeringen en abonnementen lopen vaak vanzelf door. Zo houd je overzicht en weet iemand wat er kan worden opgezegd.",
    tip: "Een polisnummer en de plek waar de polis ligt zijn genoeg; inlogcodes horen er niet bij.",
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
          text("soort", "Verzekering"),
          text("verzekeraar", "Maatschappij"),
          text("polisnummer", "Polisnummer"),
          text("op_naam", "Verzekerde"),
          text("locatie", "Plek van de polis", { wide: true }),
        ],
      },
      {
        id: "abonnementen",
        title: "Abonnementen en lidmaatschappen",
        kind: "records",
        addLabel: "Abonnement toevoegen",
        emptyText: "Nog geen abonnementen.",
        titleKeys: ["dienst", "aanbieder"],
        suggestions: ["Internet, tv en vaste telefoon", "Mobiel abonnement", "Streaming (video en muziek)", "Krant of tijdschrift", "Sportschool of club", "Apps en software", "Cloudopslag", "Donaties en contributies", "Spelletjes of kinderdiensten"],
        fields: [
          text("dienst", "Abonnement"),
          text("aanbieder", "Aanbieder"),
          text("frequentie", "Betaalfrequentie"),
          text("rekening", "Betaald van rekening"),
          long("opzeggen", "Opzeggen: hoe en waar"),
        ],
      },
      {
        id: "verzekeringen-extra",
        kind: "single",
        fields: [long("contactgegevens", "Contactgegevens van de maatschappijen"), long("opmerkingen", "Opmerkingen"), long("contracten", "Waar liggen contracten en bevestigingen?")],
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
    tip: "Hou het bij wat een ander écht moet weten. Pas medicatie aan zodra die verandert.",
    blocks: [
      {
        id: "zorgverleners",
        title: "Zorgverleners",
        kind: "records",
        addLabel: "Zorgverlener toevoegen",
        emptyText: "Nog geen zorgverleners.",
        titleKeys: ["soort", "naam"],
        suggestions: ["Huisarts", "Apotheek", "Tandarts", "Ziekenhuis of specialist", "Fysiotherapeut", "Consultatiebureau of verloskundige"],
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
          text("dosering", "Hoeveel", { secret: true }),
          text("waarvoor", "Waarvoor", { secret: true }),
          text("wanneer", "Wanneer innemen", { secret: true }),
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
          long("diagnoses", "Aandoeningen", { secret: true }),
          long("operaties", "Eerdere operaties en behandelingen", { secret: true }),
          long("hulpmiddelen", "Hulpmiddelen (zoals bril of gehoorapparaat)", { secret: true }),
          text("bloedgroep", "Bloedgroep, als bekend", { secret: true }),
          long("aandachtspunten", "Waar moeten zorgverleners op letten?", { secret: true }),
        ],
      },
      {
        id: "medische-wensen",
        title: "Medische wensen",
        intro: "Wensen rond behandeling leg je het best ook formeel vast. Houd de documenten actueel en vraag zo nodig advies.",
        kind: "records",
        addLabel: "Wensen toevoegen",
        emptyText: "Nog geen medische wensen vastgelegd.",
        titleKeys: ["voor_wie"],
        fields: [
          { ...FOR_WHOM },
          { key: "reanimatie", label: "Wil je gereanimeerd worden?", type: "select", options: ["Ja", "Nee", "Nog niet bepaald"], secret: true },
          { key: "donor", label: "Ben je geregistreerd als donor?", type: "select", options: ["Ja", "Nee", "Nog niet bepaald"], secret: true },
          { key: "wilsverklaring", label: "Heb je een wilsverklaring?", type: "select", options: ["Ja", "Nee"], secret: true },
          text("document_locatie", "Waar ligt de verklaring?", { wide: true, secret: true }),
          text("contactpersoon", "Wie neemt beslissingen als jij dat niet kunt?", { secret: true }),
          phone("contact_telefoon", "Telefoonnummer", { secret: true }),
          long("overig", "Overige wensen", { secret: true }),
        ],
      },
    ],
  },
  {
    id: "kinderen-huisdieren",
    number: 7,
    title: "Kinderen en huisdieren",
    subtitle: "Wat een ander moet weten om voor hen te zorgen",
    icon: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M17 11a2.5 2.5 0 1 0 0-5M17.5 15c2.2.3 3.5 1.8 3.5 5",
    intro: "Noteer wat anderen moeten weten om voor de kinderen en dieren te kunnen zorgen.",
    tip: "Praktisch en kort is genoeg: wat eten ze, wat doen ze overdag en waar moet iemand op letten?",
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
          long("routines", "Vaste routines (slapen, eten, ophalen)"),
          long("allergie_medicatie", "Allergieën en medicijnen", { secret: true }),
          text("verzorger", "Wie kan tijdelijk de zorg overnemen?"),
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
          long("voeding", "Eten, uitlaten en verzorging"),
          long("medicatie", "Medicijnen en bijzonderheden"),
          text("verzorger", "Wie kan tijdelijk voor het dier zorgen?"),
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
    tip: "Wachtwoorden horen in een wachtwoordmanager, niet op papier. Noteer hier welke je gebruikt en wie erbij mag.",
    blocks: [
      {
        id: "accounts",
        title: "Online accounts die ertoe doen",
        kind: "records",
        addLabel: "Account toevoegen",
        emptyText: "Nog geen accounts.",
        titleKeys: ["dienst"],
        fields: [text("dienst", "Account of dienst"), text("gebruikersnaam", "Inlognaam (e-mailadres)"), text("toegang", "Hoe komt iemand erbij als het moet?", { wide: true }), long("bijzonderheden", "Opmerking")],
      },
      {
        id: "digitale-bezittingen",
        title: "Foto's, bestanden en online bezit",
        kind: "single",
        fields: [
          long("cloud", "Waar staan foto's en video's?"),
          long("documenten_digitaal", "Belangrijke bestanden"),
          long("websites", "Websites en domeinen"),
          long("crypto", "Crypto of andere digitale tegoeden"),
          long("herstelcodes", "Waar liggen herstelcodes en tweestapsverificatie?"),
        ],
      },
      {
        id: "digitaal-vertrouwen",
        title: "Wie regelt je digitale zaken?",
        kind: "single",
        fields: [text("naam", "Naam"), text("relatie", "Relatie"), phone("telefoon"), { key: "email", label: "E-mailadres", type: "email" }],
      },
    ],
  },
  {
    id: "wensen",
    number: 9,
    title: "Mijn wensen",
    subtitle: "Persoonlijke wensen en woorden voor je naasten",
    icon: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
    intro: "Schrijf op wat jij belangrijk vindt, in je eigen woorden. Een paar zinnen zijn genoeg.",
    blocks: [
      {
        id: "wensen",
        kind: "records",
        addLabel: "Wensen toevoegen",
        emptyText: "Nog niets ingevuld.",
        titleKeys: ["voor_wie"],
        fields: [
          { ...FOR_WHOM },
          long("uitvaart", "Hoe zie je het afscheid voor je?", { secret: true }),
          text("begrafenis", "Begraven of cremeren?", { secret: true }),
          long("muziek", "Muziek of teksten", { secret: true }),
          long("bloemen", "Sfeer en bloemen", { secret: true }),
          text("sprekers", "Wie hoor je graag spreken?", { secret: true }),
          long("overige_wensen", "Verdere wensen", { secret: true }),
          long("boodschap", "Wat wil je je naasten zeggen?", { secret: true }),
          long("waarden", "Wat vind je belangrijk om door te geven?", { secret: true }),
          long("bedanken", "Wie wil je bedanken?", { secret: true }),
          long("onthouden", "Wat hoop je dat zij onthouden?", { secret: true }),
        ],
      },
    ],
  },
  {
    id: "controle",
    number: 10,
    title: "Jaarlijkse controle",
    subtitle: "Een jaarlijks moment om alles na te lopen",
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
          { key: "c_persoonlijk", label: "Onze gegevens kloppen nog", type: "checkbox" },
          { key: "c_contacten", label: "De noodcontacten kloppen nog", type: "checkbox" },
          { key: "c_documenten", label: "Documenten liggen nog op de genoteerde plek", type: "checkbox" },
          { key: "c_geld", label: "Rekeningen en inkomsten kloppen", type: "checkbox" },
          { key: "c_verzekeringen", label: "Verzekeringen en abonnementen kloppen", type: "checkbox" },
          { key: "c_medisch", label: "Medicatie en medische informatie zijn bijgewerkt", type: "checkbox" },
          { key: "c_kinderen", label: "Kinderen en huisdieren kloppen", type: "checkbox" },
          { key: "c_digitaal", label: "Online accounts en toegang kloppen", type: "checkbox" },
          { key: "c_wensen", label: "Mijn wensen heb ik opnieuw gelezen", type: "checkbox" },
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
    intro: "Voor alles wat in geen enkel ander hoofdstuk past.",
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
    if (value.length > LIMITS[type]) throw new UserError(`"${field.label}" is te lang.`);
    if (type === "date" && !DATE.test(value)) throw new UserError(`Kies een geldige datum bij "${field.label}".`);
    if (type === "phone" && !PHONE.test(value)) throw new UserError(`Vul een geldig telefoonnummer in bij "${field.label}".`);
    if (type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new UserError(`Vul een geldig e-mailadres in bij "${field.label}".`);
    if (type === "select" && !(field.options ?? []).includes(value)) throw new UserError(`Kies een waarde bij "${field.label}".`);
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
