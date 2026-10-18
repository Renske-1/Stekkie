import LegalPage from "@/components/LegalPage";

export const metadata = { title: "Privacybeleid" };

export default function PrivacybeleidPage() {
  return (
    <LegalPage title="Privacybeleid">
      <p className="text-muted">Laatst bijgewerkt: oktober 2026.</p>

      <section>
        <h2>Wie is verantwoordelijk</h2>
        <p>
          Stekkie is een klein, persoonlijk gemaakt hulpmiddel voor het bijhouden van een
          huishouden (en optioneel een verbouwing of verhuizing). Voor vragen over je gegevens of
          dit privacybeleid kun je mailen naar{" "}
          <a href="mailto:renskeroovers7@gmail.com">renskeroovers7@gmail.com</a>. Stekkie is alleen
          toegankelijk op uitnodiging: accounts worden aangemaakt en beheerd door de beheerder, die
          dezelfde persoon is als degene aan wie je deze vragen kunt stellen.
        </p>
      </section>

      <section>
        <h2>Welke gegevens verzamelen we</h2>
        <ul>
          <li>
            <strong>Accountgegevens</strong>: je e-mailadres en (versleuteld opgeslagen) wachtwoord,
            nodig om in te loggen.
          </li>
          <li>
            <strong>De gegevens die je zelf invoert</strong>: bijvoorbeeld je budget, kosten,
            spaardoelen, foto&apos;s en documenten die je uploadt. Dit is en blijft alleen voor jou
            zichtbaar.
          </li>
          <li>
            <strong>Kinderaccounts</strong>: een ouder kan voor zijn of haar kind een eigen
            account aanmaken (met een gebruikersnaam in plaats van een e-mailadres). Wat een kind
            invult, zoals zakgeld, spaarpotjes, verjaardagen, abonnementen en afspraken, is
            zichtbaar voor het kind zelf en voor de ouders van het huishouden, en voor niemand
            anders. De ouder is verantwoordelijk voor het account van het kind en kan het op elk
            moment, met alle bijbehorende gegevens, verwijderen. Stekkie houdt alleen een overzicht
            bij; er wordt geen echt geld verwerkt.
          </li>
          <li>
            <strong>Bankafschriften</strong>: als je een afschrift inleest (csv of pdf), wordt het bestand op je eigen
            apparaat gelezen en niet bewaard of verstuurd. Alleen de regels die je importeert (datum, bedrag, naam van de
            tegenpartij en omschrijving) komen in je eigen, afgeschermde gegevens. Er is geen koppeling met je bank.
          </li>
          <li>
            <strong>Contracten, taken, lijstjes en agenda</strong>: wat je daar zelf invult. Koppel je een andere agenda
            (iCloud, Google, Outlook of een rooster-link), dan bewaren we de geheime link ervan en haalt Stekkie de
            afspraken op om ze te tonen. Die link wordt nooit in de pagina getoond.
          </li>
          <li>
            <strong>Tweestapsverificatie</strong>: zet je dit aan, dan bewaart onze authenticatiedienst (Supabase) de
            sleutel waarmee je app de codes maakt, gekoppeld aan je account. Je telefoon en authenticator-app zelf
            vallen buiten Stekkie.
          </li>
          <li>
            <strong>Gescande bonnetjes</strong>: de tekst op een bonnetje wordt gelezen op je eigen
            telefoon of computer; de foto gaat daarvoor nergens naartoe. Alleen als je het bonnetje
            opslaat, komt de foto als bewijs in je eigen, afgeschermde opslag.
          </li>
          <li>
            <strong>Noodmap</strong>: gegevens die je zelf invult voor je naasten, zoals contactpersonen, documenten,
            verzekeringen, medische informatie en wensen. BSN, IBAN, medische gegevens en wensen worden versleuteld
            opgeslagen. Alleen je huishouden en de personen aan wie jij een eigen leesinlog geeft, kunnen de door jou gekozen
            onderdelen zien. Wachtwoorden en pincodes bewaar je hier niet.
          </li>
          <li>
            <strong>Technische gegevens</strong>: standaard verkeersgegevens die elke website
            verzamelt om te werken, zoals IP-adres, browsertype en tijdstip van bezoek — via de
            logs van onze hostingpartijen.
          </li>
        </ul>
      </section>

      <section>
        <h2>Waarvoor gebruiken we deze gegevens</h2>
        <p>
          Uitsluitend om Stekkie te laten werken: inloggen, jouw gegevens tonen en opslaan, en (als
          je dat aanzet) je een e-mail of pushmelding sturen. We gebruiken je gegevens niet voor
          advertenties, verkopen ze niet door aan derden, en delen ze niet met anderen.
        </p>
      </section>

      <section>
        <h2>Waar wordt het opgeslagen</h2>
        <p>
          Je gegevens staan in een database bij <a href="https://supabase.com">Supabase</a>, en de
          website zelf draait bij <a href="https://vercel.com">Vercel</a>. Beide zijn gangbare,
          professionele hostingpartijen die zelf ook aan privacywetgeving moeten voldoen. Binnen de
          database is elk account strikt afgeschermd: jouw gegevens zijn technisch alleen op te
          vragen met jouw eigen inlog, ook niet door andere gebruikers van Stekkie.
        </p>
      </section>

      <section>
        <h2>Delen met derden</h2>
        <p>
          We delen je gegevens niet met derden, met uitzondering van de partijen die nodig zijn om
          de dienst te laten draaien: Supabase (opslag), Vercel (hosting), en Google/Gmail (voor
          het versturen van systeemmails zoals een bevestigings- of wachtwoord-reset-mail).
        </p>
        <p>
          Twee functies sturen daarnaast bewust een beperkt gegeven mee naar een andere partij,
          alleen als je die functie zelf gebruikt: bij Vuilnis worden je postcode en huisnummer
          opgezocht bij de Afvalstoffendienst om de ophaaldata te tonen, en voor pushmeldingen
          loopt een melding via de pushdienst van je browser of telefoon (bijvoorbeeld Google of
          Apple).
        </p>
      </section>

      <section>
        <h2>Hoe lang bewaren we je gegevens</h2>
        <p>
          Zolang je een account hebt. Daarnaast maakt Stekkie elke week een back-up van de gegevens (de laatste 12
          blijven bewaard, in dezelfde afgeschermde omgeving). Na het verwijderen van een account kunnen jouw gegevens dus
          nog tot ongeveer 12 weken in een oudere back-up staan, waarna die vanzelf verdwijnt. Wil je je account en alle bijbehorende gegevens laten
          verwijderen, neem dan contact op met de beheerder via{" "}
          <a href="mailto:renskeroovers7@gmail.com">renskeroovers7@gmail.com</a>. De beheerder
          verwijdert dan je account definitief, samen met alle gegevens, foto&apos;s, documenten en
          bonnetjes die je hebt opgeslagen.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          Stekkie gebruikt geen advertentie- of trackingcookies. Er wordt alleen een technisch
          noodzakelijk sessiecookie gebruikt om je ingelogd te houden, en je thema-voorkeur
          (licht/donker) wordt lokaal in je browser onthouden.
        </p>
      </section>

      <section>
        <h2>Beveiliging</h2>
        <p>
          Wachtwoorden en de toegangscode worden niet leesbaar opgeslagen, ook niet voor ons. Je kunt tweestapsverificatie
          aanzetten, zodat naast je wachtwoord een code uit een app op je telefoon nodig is; dat is sterk aan te raden.
          Bestanden staan in een afgeschermde opslag en worden alleen via tijdelijke links getoond. De gevoelige
          Noodmap-gegevens (BSN, IBAN, medisch) staan bovendien versleuteld in de database. Je kunt daarnaast een
          toegangscode instellen voor een vergrendelscherm en voor het openen van documenten.
        </p>
      </section>

      <section>
        <h2>Jouw rechten</h2>
        <p>
          Je hebt altijd recht op inzage, correctie en verwijdering van je gegevens. De meeste
          gegevens kun je zelf direct in de app aanpassen of verwijderen, en via Exporteren kun je ze downloaden. Voor het
          verwijderen van je hele account neem je contact op met de beheerder. Ben je het niet eens met hoe er met je
          gegevens wordt omgegaan, dan kun je een klacht indienen bij de Autoriteit Persoonsgegevens.
        </p>
      </section>

      <section>
        <h2>Wijzigingen</h2>
        <p>
          Dit privacybeleid kan af en toe worden aangepast, bijvoorbeeld als er een nieuwe functie
          bijkomt. De datum bovenaan deze pagina geeft aan wanneer dat voor het laatst is gebeurd.
        </p>
      </section>
    </LegalPage>
  );
}
