# Skreiet

Et samarbeids-escape room for 1–5 spillere, hver på sin egen telefon. Lofoten, mars 1962. Omtrent 60 minutter.

## Slik spiller dere

1. Én person (verten) åpner spillet og trykker **Lag et rom**.
2. De andre skanner QR-koden med kameraet, eller åpner spillet og skriver romkoden.
3. Verten trykker **Start**. Gjenstandene deles ut på spillerne, så dere må snakke sammen.

Verten sin telefon holder spillet, så den må ha skjermen på og spillet åpent til dere er ferdige. Fungerer best når alle er på samme wifi.

## Teknisk

- Ren HTML og JavaScript, ingen byggesteg.
- Telefonene kobles direkte med WebRTC via [PeerJS](https://peerjs.com) (gratis offentlig meglingstjener, ingen konto).
- `vendor/` har PeerJS 1.5.4 (MIT) og qrcodejs 1.0.0 (MIT).
