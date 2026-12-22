# Havørn – Den stille himmelen

[Spill Havørn på GitHub Pages](https://andrelovaas.github.io/skreiet/havorn/)

Sommer i Lofoten. Havørner blir funnet døde, mens fuglene i resten av Nord-Norge virker friske. Du leder feltlaget som skal finne ut hva som skjer og beskytte Saga og ungene hennes.

Velg **Start spillet** for å lese innledningen eller **Velg kapittel** for å hoppe rett til en av de ti delene. Nettleseren lagrer fremdriften på enheten du spiller på.

Hvis du åpner spillet uten lyd, trykk én gang på forsiden. Du kan justere musikk, vind, sjø og fugler hver for seg i lydinnstillingene.

## Spor og låser

Hvert av de ti kapitlene har én eller to låser. Trykk på en prikk eller velg samme nummer i raden under bildet. I feltboka kan du sammenligne undersøkte spor. Velg den blå låsen for å svare. Hjemknappen tar deg tilbake til forsiden.

## Spill sammen

[Åpne flerspiller](https://andrelovaas.github.io/skreiet/havorn/?flerspiller=1)

Velg **Flerspiller**, skriv et kallenavn og velg **Lag et rom**. Verten velger startkapittel, inviterer via lenke, QR-kode eller romkode og trykker **Start for alle**. Hold fanen åpen mens dere spiller.

Opptil åtte personer kan spille sammen. Alle kan finne spor, undersøke detaljer, åpne hint og løse låsen. Verten tar laget videre. Svarutkast, notater og lydvalg er personlige. Trykk på spillertallet for å dele meldinger og invitere flere. Del romkoden kun med laget.

Spillet bruker bibliotekene i prosjektets vendor-mappe og direkte forbindelser via PeerJS. Enkelte nettverk begrenser slike forbindelser. Solospillet lagres separat i nettleseren.

## Test

Kjør `node havorn/tests/spill.cjs` fra rotmappen. Testen har en simulert forbindelse mellom nettlesere og inneholder løsningene.
