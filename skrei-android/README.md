# Mysteriet i Henningsvær for Android

Testutgaven bruker Capacitor 8. Bare Mysteriet i Henningsvær pakkes inn i appen. Bilder, språk og spillmotor ligger lokalt. Samarbeid via PeerJS og henting av Google Fonts bruker nett. QR-koden åpner nettspillet på en annen telefon. Spillere som har appen, kan skrive romkoden i den.

Bruk en ny pakke fra GitHub Actions. Eldre testfiler med navnene Skrei-test.apk og Skrei-10-test.apk fra før navnebyttet mangler disse rettelsene. Den gamle versjonen med elleve deler bruker andre romkoder.

## Bygg

Bruk Node 22 eller nyere, JDK 21 og Android SDK 36. Kjør fra mappen skrei-android.

```sh
npm install
npm run android
node mobile-test.mjs
cd android
bash gradlew assembleDebug bundleRelease
```

I Windows kan du bruke gradlew.bat. Mobiltesten bruker Chrome. Kommandoen npm run android oppretter Android-prosjektet første gang. Kjør den på nytt etter endringer i spillet.

Testpakken heter app-debug.apk. App-bundlen app-release.aab er usignert. Den foreløpige app-ID-en er com.northernlightsmysteries.skrei. Avklar denne før den første opplastingen. Sett SKREI_VERSION_CODE til en stigende heltallsverdi for hver utgivelse.

## Før lukket test

- Kjør gjennom spillet på minst to fysiske telefoner. Test romkode og QR med nettspillet, bytte av vert, skjermlås, gjenoppkobling, lyd, tilbakeknapp og lagring etter tvangslukking.
- Sjekk at spor, både i bildet og på oppgavelinja, er tilgjengelige på små og store skjermer. Test alenespill uten nett.
- Gå gjennom personvern og datasikkerhet for PeerJS, Google Fonts, spillerens navn, delte notater og lokal lagring. Legg til personvernerklæringen i appen og på butikksiden.
- Bekreft navn, ikon og app-ID. Velg Generate Signed App Bundle i Android Studio for å signere med utgiverens private opplastingsnøkkel. Oppbevar nøkkel og passord utenfor Git.
