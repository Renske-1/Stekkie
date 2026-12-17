/**
 * Onderdelen van Stekkie die je kunt kiezen. Geld (Vast budget, Huishoudboekje) en Agenda staan altijd aan. Wat je niet
 * kiest, verdwijnt uit je menu; de gegevens blijven bewaard en je kunt het altijd weer aanzetten.
 */
export type Module = { key: string; label: string; hint: string; pages: string[] };

export const MODULES: Module[] = [
  { key: "boodschappen", label: "Boodschappen en maaltijden", hint: "Een gezamenlijke boodschappenlijst, een weekmenu met budget en je recepten", pages: ["boodschappenlijst", "maaltijden", "recepten"] },
  { key: "taken", label: "Taken in huis", hint: "Wie doet wat", pages: ["taken"] },
  { key: "verjaardagen", label: "Verjaardagen", hint: "Wie wanneer jarig is, met cadeaubudget en herinneringen", pages: ["verjaardagen"] },
  { key: "energie", label: "Energie", hint: "Meterstanden bijhouden en je verbruik volgen", pages: ["energie"] },
  { key: "onderhoud", label: "Onderhoud, vakmensen en vuilnis", hint: "Herinneringen voor onderhoud, contactgegevens van vakmensen en de ophaaldagen", pages: ["onderhoud", "vakmensen", "vuilnis"] },
  { key: "documenten", label: "Documenten", hint: "Contracten, garanties en andere papieren bij elkaar", pages: ["documenten"] },
  { key: "contracten", label: "Contracten & garanties", hint: "Einddatums en opzegtermijnen, met herinneringen", pages: ["contracten"] },
  { key: "auto", label: "Auto", hint: "APK, verzekering en onderhoud van je auto, met herinneringen", pages: ["auto"] },
  { key: "sparen", label: "Sparen", hint: "Spaardoelen en spaarpotjes", pages: ["sparen"] },
  { key: "extra", label: "Extra inkomsten", hint: "Onregelmatige inkomsten naast je vaste inkomen", pages: ["extra-inkomsten"] },
  { key: "kinderen", label: "Kinderen", hint: "Een eigen omgeving voor je kinderen met zakgeld en sparen", pages: ["kinderen"] },
  { key: "noodmap", label: "Noodmap", hint: "Alles wat je naasten moeten weten als jij er even niet bent", pages: ["noodmap"] },
];

const MODULE_PAGES = new Set(MODULES.flatMap((m) => m.pages));

/** Welke onderdelen aan staan, op grond van de pagina's die iemand verborgen heeft. Een onderdeel staat aan als geen van zijn pagina's verborgen is. */
export function enabledModules(hiddenPages: string[] | null | undefined): string[] {
  const hidden = new Set(hiddenPages ?? []);
  return MODULES.filter((m) => m.pages.every((p) => !hidden.has(p))).map((m) => m.key);
}

/**
 * De nieuwe lijst met verborgen pagina's na een keuze: pagina's die niet bij een onderdeel horen (en dus uit de
 * pagina-instellingen komen) blijven zoals ze waren; de rest volgt de keuze.
 */
export function hiddenAfterChoice(existingHidden: string[] | null | undefined, selected: string[]): string[] {
  const chosen = new Set(selected);
  const keep = (existingHidden ?? []).filter((p) => !MODULE_PAGES.has(p));
  const hide = MODULES.filter((m) => !chosen.has(m.key)).flatMap((m) => m.pages);
  return [...new Set([...keep, ...hide])];
}
