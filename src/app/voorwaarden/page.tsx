import LegalPage from "@/components/LegalPage";

export const metadata = { title: "Gebruiksvoorwaarden" };

export default function VoorwaardenPage() {
  return (
    <LegalPage title="Gebruiksvoorwaarden">
      <p className="text-muted">Laatst bijgewerkt: oktober 2026.</p>

      <section>
        <h2>Over Stekkie</h2>
        <p>
          Stekkie is een gratis, persoonlijk hulpmiddel om je huishouden bij te houden — budget,
          kosten, sparen, onderhoud en documenten — met een optionele extra voor wie aan het
          (ver)bouwen of verhuizen is. Door Stekkie te gebruiken ga je akkoord met deze
          voorwaarden.
        </p>
      </section>

      <section>
        <h2>Je account</h2>
        <p>
          Stekkie is alleen toegankelijk op uitnodiging: je account wordt voor je aangemaakt met een
          tijdelijk wachtwoord. Kies na het eerste inloggen een eigen wachtwoord. Je bent zelf
          verantwoordelijk voor het geheimhouden van je wachtwoord en voor de gegevens die je invoert.
        </p>
      </section>

      <section>
        <h2>Gebruik van de dienst</h2>
        <p>
          Stekkie is bedoeld voor persoonlijk, huishoudelijk gebruik. Gebruik de dienst niet voor
          illegale doeleinden of om schade toe te brengen aan de website of andere gebruikers.
        </p>
      </section>

      <section>
        <h2>Jouw gegevens</h2>
        <p>
          De gegevens die je invoert blijven van jou. Hoe we daarmee omgaan staat in ons{" "}
          <a href="/privacybeleid">privacybeleid</a>.
        </p>
      </section>

      <section>
        <h2>Geen garanties</h2>
        <p>
          Stekkie is een gratis, in mijn vrije tijd gebouwd hulpmiddel — geen commercieel product
          met garanties. De dienst wordt aangeboden &quot;zoals hij is&quot;, zonder garantie op
          ononderbroken beschikbaarheid of foutloze werking. Stekkie geeft geen financieel of
          fiscaal advies; cijfers en berekeningen (bijvoorbeeld bij het belastingjaaroverzicht) zijn
          uitsluitend bedoeld als hulpmiddel, niet als professioneel advies.
        </p>
      </section>

      <section>
        <h2>Aansprakelijkheid</h2>
        <p>
          Gebruik van Stekkie is op eigen risico. We zijn niet aansprakelijk voor verlies van
          gegevens, gemiste herinneringen, of schade die voortvloeit uit het gebruik van de dienst,
          voor zover dat wettelijk is toegestaan.
        </p>
      </section>

      <section>
        <h2>Account beëindigen</h2>
        <p>
          Je kunt op elk moment stoppen met Stekkie door de beheerder te vragen je account te
          verwijderen (zie het <a href="/privacybeleid">privacybeleid</a> voor hoe). De beheerder
          kan een account blokkeren of verwijderen bij misbruik van de dienst.
        </p>
      </section>

      <section>
        <h2>Wijzigingen</h2>
        <p>
          Deze voorwaarden kunnen af en toe worden aangepast. De datum bovenaan deze pagina geeft
          aan wanneer dat voor het laatst is gebeurd.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Vragen over deze voorwaarden? Mail naar{" "}
          <a href="mailto:renskeroovers7@gmail.com">renskeroovers7@gmail.com</a>.
        </p>
      </section>
    </LegalPage>
  );
}
