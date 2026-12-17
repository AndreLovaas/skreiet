# Kasinokuppet – finpussnotat (revisjon 17.12.2026)

Skrevet av høy-innsats-revisjonen. Middels-tråden implementerer punktene under i `monaco/index.html` (PR 23, branch `claude/project-thread-7dutju`), og sjekker hvert punkt mot akseptsjekken. Ikke endre svarene utover det som står her.

Testet: alle 10 deler, alle ark, lås og hint i solo på 360 og 412 px (Playwright, `window.__t`). Ingen JS-feil. Ingen ark flyter ut sideveis.

## Svarene er sjekket og stemmer

| Del | Svar | Sjekk |
|---|---|---|
| 1 | 2962 | Bellandi 1.35,4 (nr 2), Ferrante 1.36,0 (19), Ashby 1.36,2 (16), Wittmer 1.36,5 (12). Garnier annullert. Entydig. |
| 2 | 15.47 | Opptatt etter 15.20: 20 (G), 21–23 (B), 24–26 (Y), 30–32 (G), 36–38 (B), 42–46 (G+Y), 51–53 (B). Første 4 ledige minutter: 15.47–15.50. Entydig. |
| 3 | 7193 | Røde av 7, 22, 19, 0, 3, 11 er 7, 19, 3. (Svarte gir 2211, men hjerter = rødt avgjør.) |
| 4 | Plass 3 | Vanlig vinner plass 2 (niere fulle av sjuere). Med J♥ som joker: 5♥6♥7♥8♥ + J♥=9♥ = straight flush. Bare plass 3 har J♥. Entydig. |
| 5 | 31-21-35 | Stemmer, men logikken har hull og vanskeligheten er for lav for en 4-er (se A5, A6). |
| 6 | 1, 3, 6, 8 | Stemmer, men løses av stempelet alene, så det spiller som en 2-er (se A7). |
| 7 | Trapp 3 → Miramare → Fiskerpassasjen | Entydig. |
| 8 | AURORE | Flaggene stemmer med de ekte signalflaggene (A, U, R, O, E). |
| 9 | Luc, kai 2 | Bevisene har et hull, og skadet é er nesten usynlig (se A8–A10). |
| 10 | A så D/E + anklage | Stemmer, men lysene på bildet og de tegnede lysene kolliderer (se B6). |

Prioritet: **A** = logikk/tekst (må fikses), **B** = layout (må fikses), **C** = valgfritt.

---

## A. Logikk og tekst

### A1. Del 3: feil i hint 2
- Fil/sted: `HINTS[2][1]`
- Nå: «Finn de innringede tallene på rulettduken. Bare noen av dem er røde.» Tallene er ringet inn i avisa, ikke på duken.
- Ny tekst: `'Finn de innringede tallene i avisa, og se på rulettduken hvilke av dem som er røde.'`
- Akseptsjekk: hint 2 i del 3 nevner avisa.

### A2. Del 3: Garniers startplass sier to ting
- `view('tider1')` sier «Tiden strykes, og han starter sist», mens avisa (`avisHtml`) sier at han starter fra rute 11 (og 16 biler starter).
- Endre i `tider1`: `Tiden strykes, og han starter sist.` → `Tiden strykes, og han flyttes bak til rute 11.`
- Akseptsjekk: tidslista og avisa sier begge rute 11.

### A3. Del 3: «Startskuddet går» kl. 15.32
- Løpet starter kl. 15 (radio1, avisa, del 1). Del 3 står på 15.32.
- `STORY[2][2][0]`: `Startskuddet går, og brølet fra tjue motorer runger mellom husene.` → `Løpet har gått i en halvtime, og brølet fra seksten motorer runger mellom husene.`
- Akseptsjekk: ingen tekst sier at løpet starter etter 15.00.

### A4. Del 3: sporet under Lucs bord
- `SPOR[0].txt`: «…hjerter knekt, med et lite hull midt i.» Hullet betyr ingenting.
- Ny tekst: `'Under kanten på Lucs rulettbord er et spillkort festet med tape: hjerter knekt. Noen har tegnet en rød ring rundt hjertet.'`
- Akseptsjekk: sporet peker mot rødt, ingen løse tråder.

### A5. Del 4: kortene ligger «opp» og ned, og Luc er ikke pokerdealer
- `STORY[3][2][1]`: `Siste hånd ligger igjen på bordet, med kortene opp. Det lukter sigar.` Hullkortene ligger med bildet ned (bord4/hand4), og Lucs bord er rulettbordet i del 3, så «Ved mitt bord er jeg alltid joker» henger løst.
- Ny tekst: `Siste hånd fra formiddagen ligger igjen, med felleskortene opp. Det var Luc som delte. Det lukter sigar.`
- Akseptsjekk: teksten sier felleskortene opp og at Luc delte.

### A6. Del 5 (vanskelighet 4): klokka er for lett, og kalenderen gir et falskt svar
Nå er klokka i speilet tegnet med speilvendte tall. Leser man tallet viseren peker på, får man 35 rett ut, og speilfella virker ikke. Det kalenderen skriver, «L. kl. 14.10», kan dessuten leses som «låste kl. 14.10», og det gir III = 10.

1. `clockFace(cx,cy,r,mins,mirror)` → legg til 6. parameter `noNum`. Hopp over tall-løkka (`for(let n=1;n<=12;n++)…`) når `noNum` er sann, og tegn i stedet en liten rombe ved 12 (symmetrisk, så den tåler speiling):
   `s+=\`<path d="M${cx} ${cy-r*.86} l${r*.05} ${r*.08} l${-r*.05} ${r*.08} l${-r*.05} ${-r*.08}z" fill="#2a1a10"/>\``
2. `speilSvg()`: `clockFace(500,420,175,10*60+35,true)` → `clockFace(500,420,175,10*60+35,true,true)`.
3. `view('notat5')`: `III = minuttviseren da jeg låste.` → `III = minuttviseren da jeg låste.<br>(Klokka over døra stoppet i samme øyeblikk. Må få den reparert.)`
4. `kalSvg()`, søndag: `'Grand Prix. L. kl. 14.10.'` → `'Grand Prix. Luc kl. 13.30.'`
5. `HINTS[4][1]`: → `'«I går» fra fredag 1. juni er 31. mai. Plata på døra er speilvendt. I speilet står det II = 21.'` (dagens «En speilvendt 21 ser ut som 15» stemmer ikke).
- Akseptsjekk: speilklokka har bare streker og en rombe øverst. Rett lest viser den 25, og korrigert for speilet blir det 35. Notatet knytter den stoppede klokka til låsingen. Kalenderen har ingen «L. kl.» som kan leses som klokkeslett. Hint 3 er uendret og stemmer fortsatt.

### A7. Del 6: stempelet løser alt, så delen spiller som en 2-er
Bare kroneskrinene stemmer med beviset, og det er nok å telle kroner. Gjør vekten nødvendig med ett kroneskrin til, som har feil vekt.
- `BOX6[3]`: `['s',60]` → `['c',60]` (12 g, som ikke står på beviset). `BOX6ANS` er fortsatt `[0,2,5,7]`.
- `STORY[5][2][1]`: `Fire har en liten krone stemplet på låsen, fire har en stjerne.` → `Fem har en liten krone stemplet på låsen, tre har en stjerne.`
- `OUTRO[5][2][0]`: → `Skrin 1, 3, 6 og 8 har Maison Orsinis krone og riktig vekt. Skrin 4 har også krone, men veier bare 12 gram og hører ikke til Azurkronen. Stjerneskrinene er kopier.`
- `HINTS[5][1]`: → `'Alle de ekte delene har Maison Orsinis krone, men ett kroneskrin er for lett. Regn om fra karat til gram.'`
- `WRONG[5]` kan stå.
- Akseptsjekk: de fem kroneskrinene er 1, 3, 4, 6 og 8, og bare 1, 3, 6 og 8 åpner. Skrin 4 alene gir feilmelding.

### A8. Del 9: tipset kan ikke bevises med et telegram
Et telegram skrives av telegrafen, så skrivemaskinfeil kan ikke følge med. I tillegg har politiets egen tekst den skadde é-en («i konvolutt fra Casino Belv*é*d*é*re»), og da peker beviset mot politiet. Gjør arket om til selve tipset:
- `ITEMS[8]`, tlg9: `s:'Telegrammet',t:'Telegram fra havnepolitiet'` → `s:'Tipset',t:'Tipset politiet fikk'`. `ICM.tlg9`: `'telegram'` → `'page'`.
- `view('tlg9')`, ny tekst (`be` er den skadde é-en):
  ```
  <p class="sub">Et maskinskrevet ark som har blåst ut av politibilen og ligger på kaia.</p>
  <p class="ty">«Båt Aurore, kai 6, kl. 16.40. Tyvene fra Casino Belv${be}d${be}re går om bord der. Skipperen vet ingenting. Pr${be}cis.»</p>
  <p class="sub" style="margin-top:10px">I margen har noen skrevet med blyant:</p>
  <p class="hw">Mottatt 14.10 i konvolutt fra Casino Belvédère. Levert i luka av en mann i croupieruniform. – Lambert</p>
  ```
- `HINTS[8][1]`: `'Se på bokstaven é i de maskinskrevne papirene.'` (uendret, men nå stemmer den).
- Akseptsjekk: bare plan9b og tipset har skadet é. Blyantnotatet har vanlig é. «Croupieruniform» utelukker Vasseur som avsender, og A.V.-lappen viser fortsatt hvem som betalte.

### A9. Del 9: skipperens kopi kan ikke være fra «forrige uke»
- `view('plan9b')`, `.sub`: `Skipperens kopi av planen. Paolo Ricci ga den til Céleste i forrige uke. Den er skrevet på maskin.` Célestes plan ble skrevet «i går kveld», og hun har ikke sett kopien (radio9).
- Ny tekst: `Skipperens kopi av planen. En gutt fra Aurore kommer løpende med den: Paolo vil vite om tiden fortsatt gjelder. Den er skrevet på maskin.`
- Akseptsjekk: ingen dato-motsigelse mellom plan9a, plan9b og radio9.

### A10. Del 9: den skadde é-en er nesten usynlig og bryter ordet
Skjermbilde: aksenten er en svak prikk langt over og til høyre, og «Belvede-re» brytes over to linjer.
- CSS linje ~335: `.be{…}.be i{…}` erstattes med:
  `.be{position:relative;display:inline-block}.be i{position:absolute;left:.3em;top:.18em;width:.36em;height:.09em;background:currentColor;transform:rotate(32deg)}.nw{white-space:nowrap}` (testet: aksenten blir en tydelig skjev strek som henger nede på e-en, som en bøyd typestang)
- `const be='<span class="be">e<i>´</i></span>'` → `const be='<span class="be">e<i></i></span>'`
- Pakk inn hele ord med `be` i `<span class="nw">…</span>` (plan9b «Belv…d…re», tlg9 «Belv…d…re» og «Pr…cis»).
- Akseptsjekk: på 360 px ser «é» i plan9b og tipset tydelig annerledes ut enn vanlig é (skjev strek som går feil vei og henger nede på e-en), og ordene brytes ikke.

### A11. Små klokkeslett
- `STORY[4][0]`: `Del 5 · kl. 15.47` → `Del 5 · kl. 15.51` (de har nettopp brukt fire minutter i gangen).
- Valgfritt: `STORY[9][0]` `kl. 21.10` → `kl. 21.40` (sola går ned rundt 21.10 i Monaco 3. juni, og teksten sier «til det ble mørkt»).

---

## B. Layout (360–412 px)

### B1. Del 1: kofferthjulene er for små å treffe
Sifrene er ca. 18 px brede, og trykkflatene ca. 20 px.
- `lock1()`: `svgI('koffert.jpg','160 240 880 440',s)` → `svgI('koffert.jpg','410 360 380 280',s)`
- Akseptsjekk: på 360 px er hvert hjul minst 40 px bredt, og ▲/▼ treffer riktig hjul.

### B2. Del 4: felleskortene er uleselige
På bordbildet er felleskortene ca. 16 px brede.
- `view('bord4')`: legg inn en stor rad før `tableSvg(false)`:
  `<svg viewBox="0 0 370 102" style="width:100%;display:block;margin:6px 0 10px">${BOARD4.map((c,k)=>cardG(c,4+k*73,4,66)).join('')}</svg>`
- Gjør det samme øverst i `lock4()` (rett etter første `<p>`).
- Akseptsjekk: 9♠ 9♦ 7♥ 6♥ 5♥ kan leses uten zoom på 360 px.

### B3. Del 6: vektlappene er kuttet og leses dårlig
Teksten «910 ct» er rotert −18° og havner halvt utenfor papirlappene på bildet, med mørk skrift på mørk fløyel.
- `skrinSvg()`: erstatt `<text x="${x+75}" y="${ty}" … rotate(-18 …)>${ct} ct</text>` med en tegnet lapp:
  `<g transform="translate(${x+70} ${ty}) rotate(-12)" pointer-events="none"><rect x="-64" y="-27" width="128" height="54" rx="8" fill="#efe2c2" stroke="#7a5a2a" stroke-width="2"/><circle cx="-50" cy="0" r="5" fill="#3a2a1a"/><text x="10" y="11" text-anchor="middle" font-family="Special Elite" font-size="30" fill="#2a1a10">${ct} ct</text></g>`
- Akseptsjekk: alle åtte vekter kan leses hele på 360 px (dra sidelengs), og ingen tekst ligger på fløyelen.

### B4. Del 8: båtnavntavla
Bokstavhjulene har små trykkflater (ca. 20 px). AURORE krever rundt 60 trykk, og ▲ betyr bakover (motsatt av kofferten).
- Gjør `S.m8` om til en streng. `lock8()` tegner de seks rutene fra `S.m8` (tom rute = ingenting), uten ▲/▼ og uten de usynlige trykkflatene. Under SVG-en kommer et tastatur:
  `<div class="kb8">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c=>\`<button data-a="eg" data-k="m8" data-v="${c}">${c}</button>\`).join('')}<button data-a="eg" data-k="m8x" aria-label="Slett">⌫</button></div>`
- CSS: `.kb8{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:10px}.sheet.th-sand .kb8 button{min-width:0;height:40px;padding:0;font:700 17px 'Special Elite',monospace}`
- `egApply`: `case 'm8':{const c=S.m8||'';if(c.length<6)S.m8=c+String(v).slice(0,1);break}` og `case 'm8x':S.m8=(S.m8||'').slice(0,-1);break;`
- `lockOk`: `if(p===7)return S.m8===BOAT8;`
- Instruksjon i `lock8`: `Tavla ved havnekontoret. Skriv båtnavnet med kritt for å finne kaia.`
- `go('Finn båten',(S.m8||'').length<6)`
- Akseptsjekk: AURORE tastes med 6 trykk, ⌫ sletter, og knappen er grå til seks bokstaver står på tavla.

### B5. Del 8: flaggene stikker ut av fyrstikkesken
- `view('fyrstikk8')`: `flagG(l,246+i*100,370,88)` → `flagG(l,276+i*86,380,74)`
- Akseptsjekk: alle seks flagg ligger innenfor eskens kant på bildet.

### B6. Del 10: to sett lys i havneinnløpet
Bildet s10 har egne lys (grønt på venstre molo, rødt på høyre, to hvite bøyer), og de tegnede lysene A–F ligger 50–100 px ved siden av. Lysene på bildet lyser hele tiden, så blinkingen drukner. Bokstavene er ca. 9 px høye.
- `LYS10` nye posisjoner:
  `[['A',162,472,'#5dff8a','fl4'],['B',70,650,'#5dff8a','fl2'],['C',870,472,'#ff3a2a','fix'],['D',362,548,'#fff6d8','fl22'],['E',613,548,'#fff6d8','fl22'],['F',940,620,'#fff6d8','fl5']]`
- `lysSvg10()`: tegn en maske over lysene på bildet før lys-gruppene:
  `<defs>…<filter id="mk10"><feGaussianBlur stdDeviation="6"/></filter></defs>` + `${[[162,472],[870,472],[362,548],[613,548]].map(([x,y])=>\`<circle cx="${x}" cy="${y}" r="22" fill="#0a1424" opacity=".92" filter="url(#mk10)"/>\`).join('')}`
- Bokstav: `font-size="30"` → `46`, `y="${y-44}"` → `y="${y-52}"`. Trykkflate `r="56"` → `r="70"`.
- Akseptsjekk: på 360 px er det bare ett lys per posisjon, A blinker hvert 4. sekund, D og E dobbeltblinker, C lyser fast, og bokstavene kan leses uten zoom.

### B7. Knappene i bunnen brytes midt i ordet
På 360 px vises «PROGRAM|MET», «SAKSMAPP|A», «SKIPPEREN|S KOPI», «SEILINGSP|LANEN» og lignende.
- `shy`: `/[A-Za-zÆØÅæøå]{10,}/g` → `{9,}`
- Legg til i `SHY`: `Programmet:'Pro-grammet',Saksmappa:'Saks-mappa',Notatblokk:'Notat-blokk',Personalkortet:'Personal-kortet',Rulettduken:'Rulett-duken',Hullkortene:'Hull-kortene',Visittkortet:'Visitt-kortet',Rangeringen:'Range-ringen',Kalenderen:'Kalen-deren',Skipperens:'Skip-perens',Seilingsplanen:'Seilings-planen'`
- Akseptsjekk: på 360 px brytes ingen knapp uten bindestrek i del 1–10.

---

## C. Valgfritt (gjør hvis det er tid)

- **C1. Eget tema for flukten (del 7–10).** Temaet med grønn filt, mahogni og gull passer godt til kasinodelene. For flukten ut på sjøen kan arkene få en marineblå lakk med samme gullramme: i render, linje ~1447, legg til klassen `${S.part>=6?' esc':''}` på `.sheet`, og i CSS `.sheet.th-sand.esc::before{background:linear-gradient(#0000,#0006),#13263d}`. Akseptsjekk: del 7–10 har blå bakgrunn bak kortene, kortene er uendret, og teksten på bakgrunnen (`.sub`) er fortsatt lesbar.
- **C2. Bruk `img/rekv/sjokart.jpg`** som bakgrunn for seilingsplanen i del 10 (`plan10`), for eksempel `svgI('sjokart.jpg','0 0 1200 800',…)` med teksten i Caveat oppå. Akseptsjekk: teksten er lesbar på 360 px. `img/papir/sjetong.webp` er heller ikke i bruk: bruk den eller slett den.
- **C3. Programmet i del 1:** startnumrene ligger oppå den røde marglinja. Flytt tallene: `x` → `x+14` i `programSvg()`.
- **C4. Sluttskjermen:** i en tvunget test (S.phase='won') skinte tittel og knapp fra skjermen bak gjennom fortellingen. Spill helt gjennom del 10 og sjekk om det skjer i ekte spill. Gjør det det, skal fortelleroverlegget ha helt dekkende bakgrunn.

## Til slutt (middels)
Spill raskt gjennom alle 10 deler solo på 360 px med svarene over. Lag i tillegg et rom med to spillere og sjekk del 4 (hver ser bare sine egne plasser) og del 8 (tastaturet synkroniseres). Oppdater svarlista i `monaco/README.md` hvis noe er endret (del 6: «skrin 1, 3, 6 og 8, ikke kroneskrin 4»). Kopier deretter `monaco/` til `/mnt/project-files/escape-room/monaco/web/`.
