/**
 * Een fout die de gebruiker moet lezen ("Vul een geldig e-mailadres in."). In de live versie verbergt Next de tekst van
 * elke gegooide serverfout, maar het kenmerk `digest` komt wel ongewijzigd in de browser aan. Daarom reist de tekst
 * daarin mee. Zet hier dus nooit een ruwe databasemelding in: gebruik daarvoor friendlyError.
 */
const PREFIX = "MELDING:";

export class UserError extends Error {
  readonly digest: string;

  constructor(message: string) {
    super(message);
    this.name = "UserError";
    this.digest = PREFIX + message;
  }
}

/** De tekst voor de gebruiker, of null als het een andere fout is. Werkt aan beide kanten van de verbinding. */
export function userErrorText(error: unknown): string | null {
  const digest = typeof error === "object" && error !== null && "digest" in error ? (error as { digest: unknown }).digest : null;
  return typeof digest === "string" && digest.startsWith(PREFIX) ? digest.slice(PREFIX.length) : null;
}
