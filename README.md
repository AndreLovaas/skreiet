# Mysteriet i Henningsvær

[Spill på norsk eller engelsk](https://andrelovaas.github.io/skreiet/index.html)

Et samarbeidsspill for 1–5 personer i Lofoten i mars 1962. Spillet har 10 deler på omtrent 20 minutter hver.

- Velg språk på forsiden. Hver spiller kan velge sitt språk. Du kan bytte underveis via husknappen og deretter velge å bli i spillet.
- Velg **Spill alene**, eller la én spiller velge **Lag et rom**. De andre skanner QR-koden eller skriver inn romkoden. Verten starter spillet. Hold vertens telefon våken og spillet åpent.
- Alle kan undersøke sporene i bildet og på oppgavelinja. Laget deler låser og hint. Hver spiller skriver i sitt eget felt. Alle kan lese hverandres notater.
- Første gang starter du i Havna. Hver del du løser åpner den neste. En hake markerer deler du har fullført på enheten. Verten velger hvor laget starter.
- Bruk **Fortsett alene** for å hente det lagrede spillet. Ved omspill av en tidligere del beholder du den opprinnelige lagringen. Start på nytt i samme del krever bekreftelse. Lagringen er lokal i nettleseren eller appen. Den flyttes ikke automatisk mellom enheter.
- Den gamle versjonen registrerte bare høyeste besøkte del. Den verdien gir ingen nye opplåsinger.

## Akershus

Etter hver av de ni første delene får laget et spor i saksmappa under **Bevis**. På Akershus bygger dere saken i fire trinn. Åpne dokumentene på bevisbordet for å sammenligne dem. Spillere som starter direkte i en opplåst finale, får også tilgang til hele mappa.

Feil koster ett minutt. Hvert trinn har tre felles hint til to minutter per hint. Når anklagen er godkjent, kan hver spiller lese avslutningen i eget tempo. Bruk **Se avslutningen igjen** på resultatsiden før dere forlater spillet. Oppdater alle telefonene før dere starter et rom med den nye finalen.

## Utvikling

Rotmappen inneholder Mysteriet i Henningsvær. De andre spillene har egne mapper. Nettspillet bruker HTML og JavaScript uten byggesteg. Telefonene kobles sammen med WebRTC via PeerJS. Mappen vendor inneholder PeerJS og qrcodejs.

Kjør `node tests/skrei.cjs` fra rotmappen for å teste de 10 delene på norsk og engelsk, lagring og simulert flerspiller. Testfilen inneholder løsningene.

[Android-utgaven](skrei-android/README.md)
