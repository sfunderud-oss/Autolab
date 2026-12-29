# AutoLab – utviklingsplan

## Prioritet 1 – én offisiell AutoLab-adresse

Cloud Run er permanent driftsplattform, med GitHub som hovedlager for kode og dokumentasjon. Alle kan bruke læringsdelen på den faste HTTPS-adressen uten konto. Ordinære oppdateringer publiseres automatisk etter grønn CI. Betydelige endringer i personvern, kostnad eller tilgang krever særskilt avklaring. Domenenavn behandles senere. [Permanent adresse](https://autolab-804438723447.europe-west3.run.app/Autolab/) · [Driftsveiledning](DRIFT.md#publiser-den-offisielle-nettsiden)

| Prioritet | Ansvar og aksept |
| --- | --- |
| Offisiell versjon | Drift har installert tjenesten i `autolab-517021` i `europe-west3`. Prosjektledelsen følger CI og revisjon. Drift åpner læringsdelen på samme adresse og verifiserer anonym tilgang, lærerkode, faglig tilbakemelding og lokal progresjon før deling. |
| Kontinuerlige utgivelser | Integrer i `develop` og send godkjente utgivelser via PR til `autolab-release`. Den beskyttede grenen krever grønn CI. GitHub Actions bruker en egen, føderert tjenestekonto for å rulle ut testet container på samme tjeneste og kontrollere den offentlige adressen. |
| Felles lærerpanel | Drift eier én lærerøkt, serverkontrollert klassetilgang, personlige elevlenker og ny tilgang til eksisterende elevprofil. Fagansvarlig verifiserer kapitteldata, feilanalyse og at resultatene er forståelige for læreren. Prosjektledelsen koordinerer læringsmotor og statistikk før gamification. [Roller og dataflyt](PRODUKSJON.md#tilgang-og-bruk) |
| Pedagogisk kvalitetsløft | AutoLab Faginnhold kartlegger og gjennomfører ett pilotkapittel i egen gren, med bevarte oppgave-ID-er, fasitkontroll og privat forhåndsvisning til pedagogisk godkjenning. Fagansvarlig vurderer om samme metode deretter kan brukes i øvrige kapitler. |
| Systemer, standarder og protokoller | Lærerutgaven samler de ni kapitlene fra faggrenen med de fire eksisterende modulene. Fagansvarlig følger opp kildekontroll og tilbakemeldinger fra lærere. Simulatoransvarlig prøver skolens eksakte utstyr før verkstedbruk. [Kartlegging og overlevering](SYSTEMER.md) |
| Prosess og PID | Lærerutgaven samler de 13 prosesskapitlene og den interaktive PID-labben. Fagansvarlig og simulatoransvarlig gjennomgår undervisningsflyten på skolens utstyr. Det separate pedagogiske pilotkapitlet vurderes i egen gren med den integrerte simulatoren som grunnlag. |
| Overgang og elevinnføring | Drift verifiserer eksport og import fra begge eksisterende adresser. Prosjektledelsen kontrollerer versjonsbytte og tilbakeføring med samme origin, før prosjekteier godkjenner overgang og avvikling. Åpne gradvis for elever på den samme adressen i lokal modus. |
| Sentral elevinnsamling | 2AUTB er aktivert på den permanente adressen. Godkjent utvidelse omfatter klassene skolen oppretter i læreradministrasjonen og samlet bruk på tvers av innlogging. Drift følger opp faktisk elevbruk, klassetilgang og rapportstatus. |

## Spillbasert mestring i den virtuelle fabrikken

**Målbilde.** Eleven skal kunne åpne «Min fabrikk», se hva som er i drift, velge et meningsfullt oppdrag og sitte igjen med et resultat som kan brukes i en fagsamtale. Tappelinjen fra kapittel 18 binder sammen de fem fagmodulene. Fabrikken er en valgfri vei gjennom det samme lærestoffet. Alle kapitler, simulatorer og øvelser kan åpnes direkte fra første dag. PID-oppdrag, skiftoppdrag og Tappeverket finnes i dagens løsning. Tappeverket har fått to ventiloppdrag og transport av to ulike laster. Neste utviklingstrinn er å følge signalet videre til kontrollrommet.

### Hva får eleven til å velge en runde til?

**Første prioritet er et reelt valg etter første leveranse.** Prøv om eleven vil løse et nytt driftsproblem når flaskene fra Tappeverket faktisk skal videre ut på båndet. Behold også muligheten til å finjustere den samme ventilen, velge fagvisning eller avslutte med fremdriften i behold.

Vi skal følge tre forskjellige utfall. Velger eleven selv en ny oppgave nå? Velger eleven å spille igjen på en annen dag? Klarer eleven senere en ukjent feil uten hjelp? Det siste avgjør om læringen sitter. Økt spilletid alene kan også bety at eleven står fast.

### Forskningsgrunnlag og valg for AutoLab

Dette er en målrettet sammenstilling av etablerte studier og tidligere kildearbeid i prosjektet. Kildene er oppgitt med DOI. Nettverkstilgangen tillot ikke ny kontroll av originalartiklene i denne planrunden. Sammenstillingen dekker både **læringsspill**, der selve handlingen trener en ferdighet, og **spillelementer** som poeng og merker. Studiene bruker ulike fag, aldersgrupper og utfall. Resultatene gir retning for utvikling. De gir ingen sikker prognose for frivillig gjenbruk i VG2 automatisering.

| Hva forskningen undersøkte | Hva vi tar med inn i AutoLab |
| --- | --- |
| **Læring og motivasjon kan utvikle seg ulikt.** [Wouters mfl. (2013)](https://doi.org/10.1037/a0031311) fant i en metaanalyse små gjennomsnittlige fordeler for læring og senere hukommelse sammenlignet med konvensjonell undervisning. Forskjellen i motivasjon var ikke statistisk sikker. Flere økter og supplerende undervisning var blant de lovende betingelsene. | Fordel én fabrikkhendelse på øving, kort faglig samtale og ny prøve i neste økt. Undersøk frivillig spill separat. |
| **Utformingen betyr noe.** [Clark, Tanner-Smith og Killingsworth (2016)](https://doi.org/10.3102/0034654315582065) sammenstilte både spill mot andre læringsformer og forbedrede spill mot enklere utgaver av samme spill. I begge sammenligningene fant de gjennomsnittlige læringsfordeler. | Sammenlign først to måter å avslutte samme ordre på. Da lærer vi mer om hva som virker i vårt spill enn om vi endrer grafikk, oppgaver og belønning samtidig. |
| **Frivillig spilling ble faktisk observert.** I [Habgood og Ainsworth (2011)](https://doi.org/10.1080/10508406.2011.553994) brukte barn mer av sin frie spilletid på en variant der matematikk inngikk i selve handlingen. Studien omfattet yngre barn og ett matematikkspill. Den sier lite om retur uken etter i VG2. | La beregningen bestemme om flasken blir fylt riktig og om transporten fungerer. Unngå å avbryte flyten med en løs quiz for å åpne neste maskin. |
| **Valgfrihet og mestring.** [Ryan, Rigby og Przybylski (2006)](https://doi.org/10.1007/s11031-006-9051-8) knyttet opplevd selvbestemmelse og kompetanse i dataspill til spillglede. Spørsmål om lyst til å fortsette gir svakere grunnlag for å si noe om faktisk retur enn observert atferd. | Gi to meningsfulle valg med synlig konsekvens. Vis elevens egen forbedring fra forrige forsøk under like vilkår. La spilleren selv velge når støtten skal tas bort. |
| **Poeng og konkurranse.** [Sailer og Homner (2020)](https://doi.org/10.1007/s10648-019-09498-w) fant positive gjennomsnittlige effekter av spillelementer. Resultatene for motivasjon og atferd var mindre robuste i metodisk sterkere studier. [Sailer mfl. (2017)](https://doi.org/10.1016/j.chb.2016.12.033) undersøkte hvordan ulike elementer støttet blant annet kompetanse og tilhørighet. | Behold samleflasker og funksjonelle oppgraderinger. Prøv samarbeid før konkurranse. Undersøk også hvem som slutter å delta. |
| **Tilbakemeldinger har svært ulik effekt.** [Wisniewski, Zierer og Hattie (2020)](https://doi.org/10.3389/fpsyg.2019.03087) fant at informasjonsinnholdet hadde betydning. | Vis planlagt stopp, målt resultat og én handling eleven kan prøve. La eleven endre samme forsøk før det kommer en ny feil. |
| **Hente frem og bruke kunnskapen senere.** [Yang mfl. (2021)](https://doi.org/10.1037/bul0000309) fant læringsgevinst ved gjenhenting i klasserom. [Cepeda mfl. (2006)](https://doi.org/10.1037/0033-2909.132.3.354) fant bedre hukommelse ved fordelt øving i studier av verbalt materiale. Riktig mellomrom avhenger av tidshorisonten. | Prøv en ny ventil eller last etter omtrent en uke. Intervallet er et praktisk skolevalg. Overføring til feilsøking på utstyr må vurderes særskilt. |

### Utviklingsrekkefølge for spillmodus

**Utgangspunkt i 0.12.97.** I `tappeverk.js` har de første seks flaskene faste verdier. Deretter varierer krav og strøm, mens handlingen fortsatt er å fylle flasken. Finventilen endrer strømmen. Laseren viser forventet sluttnivå. Etter to bom kan eleven se et ferdig utregnet stoppunkt. Gull viser presisjon og kan oppnås med støtte. Første fullføring registreres for fire samleordrer per lokal profil og nettleser. Tallene kan derfor ikke brukes til å beregne frivillige omspill eller læringseffekt.

| Rekkefølge og ansvar | Hva eleven opplever | Konkret prøve før innføring |
| --- | --- | --- |
| 1. Prosjektledelse og design, implementert i Tappeverket | Etter første ordre ser eleven de to flaskene på en pall. «Finjuster ventilen» viser et eget tidligere forsøk. «Finn feilen» starter en ordre med endret lukketid. «Avslutt skift» lagrer fremdrift og viser hva som kan tas opp igjen. | Sammenlign dagens fortsettelse med to synlige valg. Hold mål, spilltid, støtte og premier like. Eleven skal kunne stoppe og finne igjen ordren på mobil og PC. |
| 2. Faginnhold og læringsmotor, kurve og sammenligning implementert | Vis kurven for strøm ved stenging. Marker mengden som rant etter. Ved gjentatt overfylling foreslås et nytt stoppunkt eleven kan prøve. Etter mestring får eleven en ny kombinasjon av strøm og ventil. | Begge styremåtene gir samme målekrav. Skill mellom en øvelse med hjelp og en selvstendig forklaring av en ny variant. Kontroller både lavt og høyt avvik, endret strøm og enheter. |
| 3. Simulator og grafikk, implementert i Tappeverket | «Flaskene velter ved start». Eleven ser ustabile flasker ved start, prøver en lengre rampe og kontrollerer båndet ved ny last. En godkjent prøve åpner samtidig visning av referanse og faktisk fart. Neste ordre har et annet symptom. | Bruk rampe- og referansemodellen fra frekvenskapittel 8. Definer egne dokumenterte øvingsgrenser for akselerasjon og last. Vis om en endring rettet problemet og om takten fortsatt er tilstrekkelig. |
| 4. Faginnhold og systemer, neste leveranse | «Båndet går, men skjermen står stille». Eleven følger flaske, motor og signal helt til HMI. Valg av målepunkt avgjør hvilke spor som blir synlige. Den som løser saken, får en fungerende trend i eget kontrollrom. | Gjenbruk målepunktene fra skiftoppdraget. Eleven må skille foreldet avlesning fra motorstans og bekrefte diagnosen med en ny måling. |
| 5. Lærer og integrasjon | To elever tar rollene operatør og feilsøker. Én styrer, én leser trenden. De bytter før neste serie. Laget kan få hele linjen i drift sammen. | Prøv frivillig samarbeid og et likeverdig sololøp. Begge løser til slutt hver sin ukjente feil. Prøv konkurranse separat først når alle får reell øving og elevene kan velge den bort. |

**Eksempel på en runde.** En ny ventil bruker 0,6 s på å lukke i stedet for 0,3 s. Ved 120 ml/s blir etterløpet 36 ml i stedet for 18 ml. For et mål på 300 ml gir det gamle stoppunktet på 282 ml nå 318 ml. Vis begge kurvene og spør «Hva endret seg da vi byttet ventil?» Eleven kan prøve en ny innstilling eller sammenligne med halv strøm. Ved full strøm treffer 264 ml målet. Ved halv strøm treffer 282 ml, men fyllingen tar lengre tid. Bruk for eksempel ±5 ml i denne øvingen. Første ordinære flaske har ±25 ml og ville godkjent begge forsøkene ved full strøm.

**Grunner til å komme tilbake.** Etter hver ordre står det igjen en synlig endring i elevens egen fabrikk og én konkret uløst sak til neste besøk. Ved retur kan eleven fortsette saken eller velge en annen. Bruk et nytt symptom eller en annen arbeidsmåte når forrige oppgave er mestret. Unngå daglige oppmøtekrav, tap av utstyr ved fravær, tilfeldig utdelte premier og offentlige elevlister. Praktisk arbeid krever egen lærervurdering.

### Elevens vei fra første besøk til egen fabrikk

1. **Velg en arbeidsordre.** Fabrikkartet og en likeverdig liste viser utstyrets tilstand, fagmål, forkunnskap og anbefalt neste oppdrag. Eleven kan velge fri utforsking eller fortsette rett der arbeidet stoppet.
2. **Undersøk feilen.** En kort melding fra drift gjør konsekvensen tydelig. Eleven undersøker signal, graf eller dokumentasjon og forutsier hva ett tiltak vil endre. Ved behov får eleven lenke til riktig fagstoff.
3. **Øv med støtte.** Kjør en referanse, endre én ting og sammenlign utfallet. Hint kan brukes fritt. Feil er reversible og gir en faglig forklaring. Pause og nytt forsøk er alltid tilgjengelig.
4. **Vis selvstendig mestring.** Få en likeverdig variant med endret last, signal eller feilplassering. Kriteriene vises på forhånd. Eleven kan gå tilbake til øving og senere få en ny variant. Under selvstendig prøve gis forklaring etter innlevering.
5. **Overlever arbeidet.** Utstyret får en synlig ny tilstand, og beviset viser hva eleven fikk til, under hvilke forhold, og hvordan det ble kontrollert. Eleven velger en ny driftssak eller et fordypningsoppdrag. En senere økt tilbyr en kort, ny variant.

| Område på linjen | Hva eleven gjør | Hva eleven får igjen |
| --- | --- | --- |
| Målestasjonen · Måleteknikk | Skiller feil skalering fra en faktisk endring i måleverdi. | En etterprøvd målekjede og et kontrollskjema med råverdi, enhet og vist verdi. |
| Transportbåndet · Motor, kabel og vern | Begrunner valg ved en gitt last og kontrollerer løsningen mot oppgavens forutsetninger. | Et simulert transporttrinn i drift og et begrunnet dimensjoneringsvalg. |
| Drivstasjonen · Frekvensomformere | Velger rampe og etterprøver responsen ved endret last. | En funksjonsprøve til overleveringen og en ny driftsordre. |
| Reguleringen · Prosessinstrumentering | Stabiliserer prosessen og forklarer virkningen av ett regulatorvalg. | En regulert stasjon og et før/etter-forsøk eleven kan vise frem. |
| Kontrollrommet · Systemer, standarder og protokoller | Følger signalet fra felt til HMI og avgrenser et kommunikasjonsavbrudd. | En fungerende signalvei, en alarmprøve og en begrunnet feilrapport. |
| Tverrfaglig sluttoppdrag | Feilsøker en tappelinje med ukjent avvik, prøver hypotesen og overleverer anlegget til neste skift. | En samlet fabrikk i simulert drift og en mappe med utvalgte arbeidsprøver. |

Oppdragene knyttes til konkrete rader i [kompetansematrisen](KOMPETANSEMATRISE.md). Eleven kan se hvilke mål et oppdrag dekker, og hva som må demonstreres på skolens utstyr. Verkstedkompetanse krever lærerobservasjon. En simulert godkjenning gir ingen autorisasjon til praktisk arbeid.

**Tappelinje 1.** Første skift går fra PT-101 via CV-301 til HMI-501. Faginnhold kontrollerer feilsvar, enheter og forklaringer i de 16 utvidede mestringstestene. Simulatoransvarlig følger opp en variant med endret motorlast og vern. Integrasjonsansvarlig bevarer oppgave-ID-er og skiller skiftets tre aktiviteter fra kompetansemerkene. Før en ny variant tas i bruk, skal en elev kunne avbryte, gjenoppta og forklare kontrollmålingene fra skiftloggen.

**Tappeverket.** Eleven betjener en simulert fyllecelle på forsiden. Manuell styring og programmert autostopp har samme mål. Hver ordre har to ulike driftspunkter. Oppgraderingene endrer maskinens funksjon og nattskiftet gir nye utfordringer. Ved to bom viser hjelpen en konkret beregning. Den lokale flaskesamlingen er en spillbelønning som holdes utenfor vurdering og rangering.

### Belønning, nivå og repetisjon

- **Fabrikken og arbeidsprøvene er hovedbelønningen.** En reparert stasjon får liv i kartet og åpner en ny hendelse i fortellingen. Alle faglige aktiviteter er også tilgjengelige via den ordinære modulmenyen. Eleven kan velge en arbeidsprøve til muntlig gjennomgang.
- **Nivå gjelder per ferdighet.** «Øvd med støtte» krever en fullført veiledet prøve. «Mestret selvstendig» krever at eleven løser en ny variant og begrunner valget. «Brukt i ny situasjon» krever at eleven senere anvender ferdigheten i en annen sammenheng. Et kompetansemerke navngir handlingen og viser prøvevilkår, hvilke kriterier som er oppfylt og vurderingsform. Tidligere bevis beholdes.
- **XP er valgfritt og privat.** Første oppnåelse av hvert av de tre trinnene gir ett XP-trinn per ferdighet. Gjentakelse, sidevisninger, tid og raske klikk gir ingen ekstra uttelling. Læring etter feil har samme verdi som et riktig førsteforsøk. XP styrer verken karakter, tilgang til lærestoff eller konkurranseresultat.
- **Repetisjon følger behov.** Ved tegn på en konkret misforståelse foreslås én relevant øvelse med forklaring. Etter selvstendig mestring foreslås en ny variant ved neste egnede undervisningsøkt, først forsøksvis etter omtrent en uke. Eleven kan velge tidspunkt, og fravær trekker aldri ned opptjent progresjon. En ny feil gir grunnlag for veiledning.
- **Vurdering skal være etterprøvbar.** Simulatorverdier og strukturerte fagvalg kan kontrolleres automatisk mot versjonerte kriterier. En åpen forklaring kan inngå i en lærers fagsamtale. Vis «venter på faglig vurdering» når en påkrevd begrunnelse må vurderes av lærer. Egenvurdering og lærervurdering merkes tydelig.

### Første komplette oppdrag – stabiliser prosessen

Arbeidsordren starter når lasten varierer og prosessverdien avviker fra børverdien. Bruk dagens [PID-lab i kapittel 10](PID-LAB.md). Eleven sammenligner referansen og eget forsøk ved samme start, last, børverdi og varighet. Graf og tabell viser gjennomsnittlig absolutt avvik, største overskridelse og sekunder i metning. Eleven peker på én observasjon, forklarer en sannsynlig årsak og prøver deretter en ny last selvstendig.

Før utprøving fastsetter fag- og simulatoransvarlig tallfestede akseptgrenser for hver variant i simulatorens enheter, med én godkjent og én underkjent referansekjøring per kriterium. Flere regulatoroppsett skal kunne godkjennes når de møter kravene. Avspillingsfart og pause skal gi samme faglige utfall. Når kriteriene er nådd, får eleven en stasjon i drift, en før/etter-sammenligning og et valg mellom feilsøking av målesignal og en vanskeligere last. Fysisk verkstedprøve vurderes særskilt.

### Visuell utforming og tilgjengelighet

Bruk en gjenkjennelig industrilinje med samme instrumentnavn, enheter og symboler som i fagmodulene. På mobil viser første skjerm symptomet, målet og én hovedhandling. Under forsøket får trend og betjening plassen, og ved overlevering vises to sammenlignbare kurver med samme skala. På PC kan arbeidsordre og instrument vises side om side. Kartet kan alltid byttes mot en liste. Vis driftstilstand med symbol og tekst. Tilby tabell for graf, tastaturbetjening, synlig fokus, tydelige trykkflater og redusert bevegelse. En elev skal kunne pause og gjenoppta midt i oppdraget. Før utvidelse prøves hele reisen på fysisk mobil, PC og med tastatur.

### Samarbeid, vennlig konkurranse og styring

| Omfang | Regler |
| --- | --- |
| Individuelt | Personlig rekord gjelder faglig resultat under sammenlignbare forhold. Progresjon vises til eleven og til lærere med tilgang til klassen. Eleven kan delta i undervisningen uten å spille eller konkurrere. |
| I klassen | Læreren kan åpne en tidsavgrenset lagutfordring. Elevene bytter på å stille inn, lese av og forklare. Flere lag kan klare samme oppdrag. For et individuelt merke må eleven vise ferdigheten selv. Ingen offentlig individuell rangering. |
| Mellom klasser | Hver klasses lærer velger aktivt samme mål, nivå og periode. Klassen måles på andelen av en på forhånd fastsatt deltakergruppe som når målet. Fravær, ulike forkunnskaper og små grupper gjør sammenligningen usikker. Vis avrundede andeler eller felles milepæler. Foreslått startgrense er minst ti deltakere per klasse, med skjerming også når et resultat eller en endring kan avsløre enkeltpersoner. Grensen må vurderes før åpning. |
| Administrator | Én hovedbryter for spillelementer, av ved førstegangsinnføring. En egen tillatelse for konkurranse, også av ved innføring. En klasselærer kan velge aktivitet for egen klasse innenfor disse rammene. Når hovedbryteren slås av, skjules spillvisningene og nye spillbelønninger stopper. Ordinær læring, aktiv fagstatistikk og tidligere bevis bevares. Når den slås på igjen, gjenopptas spillet uten etterutdeling for perioden det var av. |

### Læringsmotor, statistikk og personvern

- Hvert oppdrag deklarerer stabil oppdrags-ID, fagmodul, kapittel, ferdighet, versjon, scenario og vurderingskriterier. Én felles motor bruker dette til visning, anbefaling og belønning. Behold eksisterende kapittel-ID-er, lagringsnøkler og elevprofiler. Hver faggren leverer scenario og fasit gjennom samme grensesnitt.
- Åpen bruk beholder fabrikk og bevis lokalt per profil. Kun dagens anonyme uketall per modul inngår sentralt fra slike besøk. Opplys eleven om hva som blir borte hvis lokale nettleserdata slettes. En lokal profil på en delt enhet gir ingen sikker identitetsbekreftelse. Tilby eksplisitt valg ved eventuell overføring til en innlogget profil. Lokal historikk kan følge som egenvurdering. Sentralt verifiserte merker forutsetter kontrollerbar dokumentasjon.
- For en skoleopprettet klasse gjenbrukes elevøkten, Firestore, hendelseskøen og rapportløpet. Bruk minst mulig data, fortrinnsvis oppdragsversjon, kriterieutfall og nivå. Kurver og fritekst beholdes som utgangspunkt lokalt. Serveren kontrollerer rolle, tilordnet klasse, aktiv bryter og gyldig grunnlag for hvert merke. Klienten får aldri tildele sentrale merker eller fastsette egen klasse. Avklar nye personidentifiserbare felt, lagringstid og sletteflyt før produksjon.
- Gjenbruk samme hendelses-ID ved nettbrudd og gjentatt levering. Unik tildeling per elev, ferdighet og trinn gjør to samtidige godkjenninger ufarlige. Ved uavklart bryterstatus kan eleven øve lokalt. Del aldri ut sentral XP for en hendelse hvis serveren ikke kan bekrefte gyldig aktivering. Skjemaendringer skal kunne leses sammen med eldre hendelser.
- Lærerpanelet viser for tildelte klasser hvem som har øvd med støtte, mestret selvstendig eller trenger hjelp med et bestemt kriterium. Læreren kan åpne klassens fordeling, filtrere på periode og fagmodul og velge et undervisningstiltak. Vis antall med vurderingsgrunnlag og antall uten forsøk separat. Google Sheets bruker eksisterende beskyttede eksport og kun avtalte rapportkolonner. Mellom klasser deles bare godkjente, skjermede aggregater.

### Leveranser og beslutning om videreføring

Bruk [klasseopplegget og vurderingskriteriene](EVALUERING.md#spillglede-og-læring-i-tappeverket) før første endring og etter hver avgrenset forbedring. Mål frivillig neste runde, faktisk retur ved en senere anledning og selvstendig løsning av en ny oppgave hver for seg. Utvikling kan fortsette parallelt. Ved høy aktivitet og svak overføring justeres oppdraget før det brukes som grunnlag for faglig vurdering. Ved økt press eller skjev deltakelse slås konkurranse av. Ved svikt i klasseavgrensning stoppes funksjonen.

For hver leveranse skal fagansvarlig kontrollere fasit og to likeverdige varianter. Integrasjon tester mobil, tastatur, omspill, to faner, nettbrudd, eldre progresjon, elevbytte, begge brytere, klassegrenser og tilbakeføring. Endret rapportering krever en syntetisk prøve gjennom Firestore og autorisert Sheets-eksport. Bruk samme publiseringsløp og samme adresse.

## Ansvar og neste leveranse

| Arbeidsområde | Ansvar | Neste leveranse og aksept |
| --- | --- | --- |
| Faginnhold og pedagogikk | Fagansvarlig lærer eier læringsmål, fagtekst, oppgaver, fasit, kilder og verkstedvurdering. | Gjennomgå prosesskapitlene i [PR #1](https://github.com/sfunderud-oss/Autolab/pull/1) og de tolv frekvenskapitlene på fysisk mobil. Kontroller fasit, enheter og kilder i hele oppgavebanken, og kontroller normhenvisningene mot NEK 400:2026 og Montørhåndboka. |
| Simulatorer og praktiske øvelser | Simulatoransvarlig eier modellene, betjeningen og de automatiserte scenariene. Fagansvarlig bekrefter faglig oppførsel. | Verifiser PID-trend, pause, enkeltsteg, metning og referanseforsøk, samt avsluttende prosessoppdrag ved to laster. Sammenlign med skolens prosessutstyr og med riktig MX2-variant, fastvare og frontpanel før verkstedbruk. |
| Infrastruktur og data | Driftsansvarlig eier profil, innlogging, kø, API, mottak, lærerportal, CI og Google-oppsettet. Skoleeier godkjenner behandling av reelle elevdata. | Følg opp rapportstatus, tilgang, oppbevaring og gjenoppretting etter [produksjonskontrollen for 2AUTB](DRIFT.md#aktiver-2autb-i-produksjon). |
| Prosjektledelse og integrasjon | AutoLab Ledelse vedlikeholder prosjektstatus, samordner delte filer og vurderer PR-er og testbevis. Prosjekteier godkjenner særskilt aktivering av reell elevinnsamling. | Knytt hver versjon på den faste adressen til GitHub-commit, Cloud Run-revisjon og containerdigest. |

## Samordning av parallelle endringer

- Lærerpanelet og tilgangsreglene eies av drift og integrasjon. Oppdater felles hendelsesskjema med prosjektledelsen når fagmodulene legger til nye aktiviteter. Lastforsøkene i [PR #7](https://github.com/sfunderud-oss/Autolab/pull/7) ligger i prosessmodulen. Simulatoransvarlig og fagansvarlig følger opp verkstedprøven.
- Ta utgangspunkt i oppdatert `develop` og bruk egen gren, isolert arbeidsområde og PR mot `develop` per leveranse. Oppgi berørte filer og delte grensesnitt i PR-en. Sammenlign med åpne PR-er før oppstart og før sammenslåing. Prosjektledelsen avtaler rekkefølge når to leveranser trenger samme fil.
- [PR #1](https://github.com/sfunderud-oss/Autolab/pull/1) endrer prosessmodulen og de delte filene `frekvens.js`, `index.html`, `tests/data.spec.js` og `tests/production.spec.js`. Fagansvarlig og simulatoransvarlig gjennomgår dette sammen. Planlegg nye endringer i de delte filene med prosjektledelsen. Behold URL-er, kapittel- og oppgave-ID-er og lagringsnøkler. Visningsrekkefølge og kapittel-ID styres hver for seg.
- Publiseringsarbeidet endrer felles oppgavevisning i `learn-quiz.js` kun for å gjøre eksisterende oppgave-ID tilgjengelig for tilbakemelding. Kontroller denne filen på nytt hvis det pedagogiske pilotkapitlet endrer læringsmotoren. Domenearbeid, Cloud Run og tilbakemeldingsmottak ligger hos drift.
- Kapittel 18 bruker modul-ID `systemer`, kapittel-ID `k1`–`k9` og eksisterende lærerkommentarer. Integrasjonen beholder begge modulkortene på forsiden og forener kilde- og kompetansedokumentasjonen. Prøv direktelenker, lærerkommentarer og lokal progresjon ved endringer i felles navigasjon eller lagring. [Integrasjon](SYSTEMER.md#integrasjon-og-overlevering)
- Drift kan parallelt verifisere eksisterende k1–k4 i TEST og utvikle mottaksstøtte for k5–k13 i `server/schema.js` og det eldre TEST-mottaket `sheets/Code.gs`. Samordne aktiveringen i prosessmodulen og endringen av felles nettlesertester etter at mottaksstøtten er verifisert. Prøv mestring, aktivitet og svarutfall fra både gamle og nye kapitler. Test eldre lokal progresjon, omlevering og avvisning av ukjente kapittel-ID-er.

## Rekkefølge fram mot godkjenning

1. Integrer faggrenene via `develop` og rull ut kvalitetssikrede forbedringer gjennom `autolab-release`.
2. Åpne læringsdelen uten innlogging på den permanente adressen. Sjekk oppstart, direktelenker, lokal mestring, fysisk mobil og faglig tilbakemelding med eksisterende lærerkode. Avvikling av GitHub Pages og Sites skjer etter verifisert overgang og prosjekteiers godkjenning.
3. Bruk sentral innsamling for 2AUTB på den samme adressen. Del ut personlige engangslenker fra lærerpanelet og følg opp rapportene etter de første klasseaktivitetene. [Produksjonsplan](PRODUKSJON.md) · [Driftsveiledning](DRIFT.md#aktiver-2autb-i-produksjon)

## Fase 1 – grunnlag
- [x] Sikre eksisterende versjon som utgangspunkt på main.
- [x] Opprette develop fra stabilt utgangspunkt.
- [x] Skrive prosjektinstruks, pedagogisk standard, status og endringslogg.
- [x] Legge inn automatiserte Playwright-regresjonstester for begge fagmodulene i desktop- og mobilvisning.
- [x] Kjøre testene og rette avdekkede feil i rulling og oppgavetrekking før ombygging.
- [x] Legge til arbeidsflyt for Playwright i GitHub Actions med rapport og feildiagnostikk.
## Fase 2 – felles læringsmotor
- [x] Flytte felles CSS og navigasjon med eksisterende faginnhold i behold.
- [x] Samle svarrespons, rulling, tallformatering og senkede indekser.
- [x] Definere felles oppgaveskjema og tilpasse de eksisterende oppgavebankene.
- [x] Dele quiz- og testlogikk for begge modulene, med egne simulatorer og industrioppgaver.
- [x] Dele lagringsadapter med eksisterende lagringsnøkler og datastruktur.
- [x] Kontrollere at eksisterende oppgavebanker og lokal progresjon er bevart og kjøre Playwright etter hvert deltrinn.
- [x] Støtte læringsblokker og interaktive aktiviteter for frekvensomformerpiloten. Se [læringsmotoren](LAERINGSMOTOR.md).
- [ ] Full faglig kontroll av alle oppgaver og normgrunnlag.
## Fase 3 – publisering
- [x] Klargjøre personlig utviklingsforhåndsvisning av `develop` for evaluering.
- [ ] Gjennomføre godkjenningsrutinen for første offisielle Cloud Run-revisjon. Verifisere dataovergang før eventuell godkjent avvikling av tidligere adresser.
## Fase 4 – lærerportal
- [x] Felles lokal elevprofil og migrering i alle fagmoduler.
- [x] TEST-kø, feltvalidering, idempotent Apps Script-mottak, tilgangskontroll i TEST-mellomledd og automatiske tester. [Dataveiledning](DATA.md)
- [x] Sammenligne permanente alternativer og dokumentere anbefalt arkitektur, kostnad, drift og innføringsrekkefølge. [Produksjonsplan](PRODUKSJON.md)
- [x] Implementere personlig elevkode, husket økt og separat lærerinnlogging med klasseadministrasjon.
- [x] Implementere journalføring, arkeksport, sperring og sletting. Teste app og mottak med fiktive data.
- [x] Dokumentere skoleeiers og prosjekteiers godkjenning av sentral innsamling for 2AUTB.
- [x] Verifisere Firestore, Google Sheets og planlagt eksport i eksisterende Google Cloud-prosjekt, og bekrefte sentral drift for 2AUTB.
- [ ] Evaluere elevenes faktiske bruk og hvordan lærerne bruker statistikken.
## Fase 5 – fagmoduler
- [x] Implementere og regresjonsteste pilotkapitlene 2, 3 og 7 for frekvensomformere på `develop`.
- [x] Kontrollere MX2-taster, sekvenser og valgte koder mot 3G3MX2-manual I570-E2-02F.
- [x] Bruke godkjent pilotretning til å fullføre alle tolv kapitler og den avsluttende arbeidsordren. Se [FREKVENS.md](FREKVENS.md).
- [x] Utvide MX2-treningen med F004 og d003, kontrollert mot I570-E2-02F.
- [x] Knytte alle tre moduler til AUT02-03 og dokumentere samlet utviklingsversjon. [Kompetansematrise](KOMPETANSEMATRISE.md) · [Evaluering](EVALUERING.md)
- [ ] Sammenligne skolens konkrete MX2-variant, fastvare og panel med treningsmodellen før verkstedbruk.
- [ ] Gjennomgå den samlede modulen med lærer på fysisk mobil og i en godkjent praktisk verkstedøkt.

- [x] Prosessinstrumentering og regulering med fire kapitler, målekjede, tankdynamikk, P/PI-regulering og sløyfefeilsøking.
- [ ] Gjennomgå og integrere utvidelsen til tretten kapitler med PID i sanntid fra [PR #1](https://github.com/sfunderud-oss/Autolab/pull/1).
- [ ] Verifisere og aktivere sentral rapportering for prosesskapitlene k5–k13.
- [x] Legge til gjentakbar varierende last og samle børverdi og regulatorledd ved trendgrafen. [PID-lab](PID-LAB.md)
- [ ] Prøv prosessmodulen mot skolens regulator, sensor og prosessutstyr i verkstedet.
- [x] Kartlegg kapittel 18 og bygg ni kapitler med læringsmål, simulatorer, kilder, feilsøking, øving, selvstendige arbeidsoppdrag og mestringstest.
- [ ] Gjennomgå pedagogikken og prøv fysisk CODESYS-oppsett, nøyaktig MX2-variant, HMI og I/O for skolebenken. Gjennomgå direkte læreplanhenvisning og Omrons produktmanual på nytt før fysisk oppsett.
- [ ] Integrer `systemer` mot oppdatert `develop` etter faglig godkjenning og test på fysisk mobil før ordinær utgivelse.

## Godkjent visuell retning for fabrikken

Produkteier har godkjent ett sammenhengende isometrisk anlegg med fem betjenbare områder på den eksisterende startsiden. Bruk [designføringene](PEDAGOGIKK.md#visuell-standard-for-den-virtuelle-fabrikken) fra første leveranse. Utvid de fem modulene fortløpende mens lærerne evaluerer tidligere oppdrag. Prioriter synlig virkning av elevens handlinger, egne faglige bevis og realistiske driftsoppdrag. Spillmodus og konkurranser har separate brytere.
