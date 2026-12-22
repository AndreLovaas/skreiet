# Havørn – Den stille himmelen

[Spill Havørn fra grenen havorn](https://raw.githack.com/AndreLovaas/skreiet/havorn/havorn/index.html)

Sommer i Lofoten. Havørner blir funnet døde, mens fuglene i resten av Nord-Norge virker friske. Du leder feltlaget som skal finne ut hva som skjer og beskytte Saga og ungene hennes.

Velg **Start spillet** for å lese innledningen eller **Velg kapittel** for å hoppe rett til en av de ti delene. Nettleseren lagrer fremdriften på enheten du spiller på.

Hvis du åpner spillet uten lyd, trykk én gang på forsiden. Du kan justere musikk, vind, sjø og fugler hver for seg i lydinnstillingene.

## Spor og låser

Hvert av de ti kapitlene har én eller to låser. Trykk på en prikk eller velg samme nummer i raden under bildet. I feltboka kan du sammenligne undersøkte spor. Velg den blå låsen for å svare. Hjemknappen tar deg tilbake til forsiden.

## Laboratoriet

I del 4 kan du åpne anatomiboka fra spor 3 eller fra rekvisittene. Forstørr organsiden og trykk på bokstavene for å sammenligne de to rapportene.

I del 5 undersøker du to biopsier i et simulert elektronmikroskop. Dra bildet, bruk piltastene eller velg en rute i kartet. Zoom med to fingre, musehjulet eller pluss og minus. Velg mellom tre lag. Fra 3× kan du lagre bilder ved å trykke på partiklene. Bildene blir delt med laget. Velg et bilde fra hver fugl og en profil fra atlaset i låsen. Virusnavnene, prøvene og tegnsystemet er oppdiktet for spillet.

Har du spilt tidligere, begynner de to endrede kapitlene på nytt. Dine notater og de andre kapitlene beholdes.

## Spill sammen

[Åpne flerspiller](https://raw.githack.com/AndreLovaas/skreiet/havorn/havorn/index.html?flerspiller=1)

Velg **Flerspiller**, skriv et kallenavn og velg **Lag et rom**. Verten velger startkapittel, inviterer via lenke, QR-kode eller romkode og trykker **Start for alle**. Hold fanen åpen mens dere spiller.

Opptil åtte personer kan spille sammen. Alle kan finne spor, undersøke detaljer, åpne hint og løse låsen. Verten tar laget videre. Svarutkast, notater og lydvalg er personlige. Trykk på spillertallet for å dele meldinger og invitere flere. Del romkoden kun med laget.

Spillet bruker bibliotekene i prosjektets vendor-mappe og direkte forbindelser via PeerJS. Enkelte nettverk begrenser slike forbindelser. Solospillet lagres separat i nettleseren.

## Test

Kjør `node havorn/tests/spill.cjs` fra rotmappen. Testen har en simulert forbindelse mellom nettlesere og inneholder løsningene.
