# Systemer, standarder og protokoller

## Faglig kartlegging før utvikling

Hele kapittel 18, trykte s. 211–277, er gjennomgått i vedlegget *Automatiseringssystemer 2. Reguleringsteknikk og sikkerhet*, Jon Eirik Standal Darre og Petter Skaraas, Fagbokforlaget, 1. utgave, 2022. Boka går fra roller og signalkjeder via feltutstyr, nettverk og protokoller til overordnede systemer, alarmer og sikkerhet. Øvingsløpet i AutoLab bruker en konstruert tappelinje og flytter nettverksberegninger og transaksjoner tidlig i løpet, slik at eleven får et målbart grunnlag for å feilsøke senere.

| AutoLab-kapittel | Bokas grunnlag og illustrasjoner | Læringsmål og egen aktivitet |
| --- | --- | --- |
| 1 Styring, regulering og kontroll | S. 211–224. Fig. 18.1–18.15 viser regulatorblokker, IT/OT, DCS, distribuerte I/O, kabelvei, feltbuss og en sammenhengende reguleringssløyfe. | Følg feltmåling til PLS, HMI, pådrag og overordnet system. Prøv et fysisk inngangssignal på en virtuell linje. |
| 2 Kabling, Ethernet og seriell buss | S. 224–233, 240–241. Fig. 18.16–18.29 og 18.38–18.39 viser kabel/konnektor, RS-grensesnitt, terminering og topologi. | Koble virtuelle noder til riktig medium og avgrens kabelbrudd. Forklar forskjell på grensesnitt og overføringsregler. |
| 3 IP-adresse, maske og nettverk | S. 214–215, 255–261. Fig. 18.3 og 18.70–18.73 gir arkitekturbakgrunn. IPv4-plan, maske og gateway er supplert fagstoff. | Sett IP og CIDR-prefiks, beregn nettadresse og feilsøk to endepunkter uten ruter. |
| 4 Modbus TCP og registerkart | S. 252–253, fig. 18.62–18.63, om forespørsel, svar og rammer. Detaljer om funksjonskoder og adresser er supplert. | Bruk fiktivt registerkart til å lese og skrive, forklar skalering og skill tidsavbrudd fra unntakssvar. |
| 5 Modbus RTU og RS-485 | S. 226–232 og 252–253, særlig fig. 18.21 og 18.26–18.29 og 18.62. | Samordne enhetsadresse, baud og paritet. Bruk observasjoner til å avgrense seriefeil og kontrollere gjenoppretting. |
| 6 Velg protokoll for felt og bygg | S. 233–259. Fig. 18.30–18.61 og 18.64–18.71 viser bolig, bygg, AS-i, IO-Link, Foundation Fieldbus, PROFIBUS, PROFINET, EtherCAT og Ethernet-APL. | Sammenlign krav til lokal sensor, syklisk I/O, prosessfelt og bygg. Begrunn valg og dokumenter interoperabilitet og levetid. |
| 7 Fra feltdata til produksjonsdata | S. 260–267. Fig. 18.72–18.78 viser OPC UA, meldingsmønstre, virksomhetsnivåer og Edge/Fog. | Følg data i klient/tjener og utgiver/abonnent. Skill PLS, SCADA, MES, ERP og lokal databehandling. |
| 8 HMI, alarmer og sikkerhet | S. 268–277. Fig. 18.79–18.86 viser operatørbilder, alarmprioritet, hendelser, SAS, samband og AUV. | Observer forskjellen mellom kvittering, normaltilstand og sikkerhetsutkobling. Planlegg visning ved kommunikasjonsbrudd og vurder støttesystemer. |
| 9 Idriftsett og feilsøk tappelinjen | S. 214–223, 252–253 og 268–275. Samler bokas signal- og arbeidsprinsipper. | Gjennomfør koblings- og adresseplan, test TCP og RTU, rett første avvik og dokumenter ny funksjonsprøve. |

Bokas begreper og eksempler er brukt som grunnlag for egne forklaringer. Diagrammer, nettadresser, registre, signaler og akseptkriterier i øvingene er konstruert. Eldre produktgrenser og figurverdier er ikke brukt som prosjekteringsverdier. RS-485 forklares som et differensielt elektrisk grensesnitt. PROFIBUS DP behandles separat fra PA, og Foundation Fieldbus H1 omtales som en prosessfeltbuss med egen fysisk utforming. Modbus TCP modelleres med MBAP, og CRC og adresse 0 omtales i seriell RTU-sammenheng. Tidsbruk, redundans og sikkerhetsnivåer er produkt- og anleggsavhengige.

## Læreplankobling

Modulen støtter målområdene programmering og funksjonstest i automatiseringssystemer, konfigurering og prøve av HMI, dokumentasjon, måling og systematisk feilsøking, samt industriell kommunikasjon og digital sikkerhet. Matrisen bruker prosjektets dokumenterte AUT02-03-grunnlag. Udirs offentlige side og Grep-endepunktet avvises av arbeidsmiljøets nettverksproxy, så direkte kontroll av gjeldende ordlyd står igjen. [Kompetansematrisen](KOMPETANSEMATRISE.md) · [Udir AUT02-03](https://www.udir.no/lk20/aut02-03)

## Læringsløp og vurdering

PID-piloten er pedagogisk referanse. Hvert kapittel starter med et praktisk behov og har en styrt sekvens der eleven forutsier, prøver, observerer og forklarer. Et selvstendig arbeidsoppdrag overfører prinsippet til et nytt problem. Kapittel 9 samler koblings- og adresseplan, registerkart, funksjonsprøve, feilsøkingslogg og overlevering. I øving får eleven seks oppgaver per kapittel med hint, valg eller numerisk svar og faglig forklaring. Mestring trekker to fra hver av fem faggrupper. To av spørsmålene i hver prøve krever at eleven tolker et oppgitt diagram, et datasett eller en logg. Forklaring og fasit kommer etter testen.

Modbus-simulatoren viser syntetiske telegramfelt, en åpen registertabell, lese- og skrivesvar, unntak og tidsavbrudd. IPv4-modellen simulerer direkte samband uten ruter og bruker prefiks `/1`–`/30`. Signalkjeden, historikken og HMI viser hva utstyr fortsatt kan gjøre ved avbrudd, og hvilke data som blir foreldet. Avsluttende funksjonsprøve inneholder forskjellige avvik i IP-plan, fysisk samband, RTU-adresse og skalering. Simulatorene kjører i nettleseren uten kommunikasjon med fysisk utstyr. Numeriske svar er kontrollert uavhengig av bankens fasit, inkludert desimalkomma, enhet og aksepttoleranse.

## Skolebenk og kildekontroll

| Utstyr eller fagstoff | Kontrollert grunnlag | Før fysisk utprøving |
| --- | --- | --- |
| WAGO CC100 | WAGOs eksempel for 751-9301 dokumenterer seriell Modbus RTU i Node-RED med en energimåler. WAGOs firmwareveiledning viser nettinnstillinger og statisk IPv4. | Identifiser varenummer, port, fastvare og reell verkstedtopologi. [Produsentens serieeksempel](https://github.com/WAGO/cc100-serial-communication/tree/f9a2cb69a63356813bfb698cc987b36d5049cd5c) · [CC100-firmware](https://github.com/WAGO/cc100-firmware) |
| CODESYS | WAGO oppgir CODESYS 3 fra firmware 23 for CC100. Serieeksemplet bekrefter maskinvarestøtte, mens CODESYS-prosjektet krever eget oppsett. | Kontroller installert CODESYS-versjon, enhetsbeskrivelse, kommunikasjonskomponent, rolle og eventuelle lisenskrav. [WAGO Firmware SDK](https://github.com/WAGO/cc100-firmware-sdk/tree/b2a09cc66ad07af54a34701d6cfc90f31aca5cd0) |
| Omron MX2 | Tredjepartsdriveren `pymx2` bruker seriell Modbus over RS-485 og CRC-16. Eksakt MX2-variant og Omrons manual for serieoppsettet er ikke verifisert i denne leveransen. | Kontroller typekode, manual, klemmeskjema, register, aktiv kommando- og referansekilde og eventuelle opsjoner. Simulatoren gir ingen produktparametere for Ethernet eller registeradresse til MX2. [Driverkode](https://github.com/vpaeder/pymx2/tree/030a6dcb56fe42c36b379f8362452b4c72281c9e) |
| HMI, distribuert I/O, sensor og aktuator | Forklaringene bruker HMI som vist endepunkt, konstruert I/O-stasjon og standard begreper for digitale og analoge signaler. Skolens konkrete modeller og drivere var ukjente. | Hent typeplater, kontroller grensesnitt, taggkilde og signaltype, og bruk skolens koblingsskjema og godkjente funksjonsprøve. |
| Protokoller og adresser | `libmodbus` kontrollerer referansene for 03, 04 og 06 og for serieparametere. IPv4-eksemplene er kryssjekket med `ipaddress`. OPC Foundation, Eclipse Paho og Matter SDK brukes som supplerende kilder i relevante kapitler. | Ved fysisk oppsett brukes protokollvalg, registerkart og tids- eller EMC-krav fra anleggs- og produktdokumentasjon. [Implementasjonsdokumentasjon](https://github.com/stephane/libmodbus/tree/master/docs) |

## Integrasjon og overlevering

`codex/systemer-protokoller` tar utgangspunkt i PR #3 (`d32b918`) for å prøve lærerflyten med modul, valgfri oppgave, kapittel og versjon. Integrasjonsrekkefølgen følger statusen i AutoLab Ledelse. Gjennomgå prosess og PID i PR #1 og #2 i den dokumenterte rekkefølgen. Når avhengighetene er på `develop`, sammenlign faggrenens diff med oppdatert `develop` før sammenslåing og retest. [PR #1](https://github.com/sfunderud-oss/Autolab/pull/1) · [PR #2](https://github.com/sfunderud-oss/Autolab/pull/2) · [PR #3](https://github.com/sfunderud-oss/Autolab/pull/3)

Prøvesammenslåing mot PID-lab `8240e4d` viste konflikt i `index.html`, `CHANGELOG.md` og `KOMPETANSEMATRISE.md`. Startsiden legger begge kortene på samme HTML-linje. Legg kortet for `systemer.html` etter det oppdaterte prosesskortet og behold begge endringene i dokumentasjonen. Dersom pedagogisk PID-pilot `2145396` tas inn i samme omgang, gjennomgå også `ROADMAP.md`. Git kunne kombinere endringen i læringsmotoren fra de to arbeidene.

Inngangen er `systemer.html#kapittel-1`. Modul-ID er `systemer`, kapittel-ID `k1`–`k9` og oppgave-ID følger `systemer:<kapittel>:test:<faggruppe>-<nummer>` eller `systemer:<kapittel>:oving:<nummer>`. `concept` gir stabil fagbegrep-ID. Oppgave-ID-er skal beholdes ved retting. Byttes oppgaven ut, får den en ny ID. Lokal progresjon bruker `autolab.systemer.v01` med profil-ID når profil er aktiv. Skolens lærerfunksjon bruker bare den eksisterende kanalen for faglig tilbakemelding. Eksport/import gjenbruker appens konflikt- og overskrivingskontroll.

Formatene passer eksisterende hendelsesfelter for resultater og svaranalyse. Lokal fullføring har antall riktige og antall spørsmål i læringsmotoren. Aktivering av sentrale resultater krever særskilt skjemautvidelse og verifisering av dataflyt i et godkjent TEST-miljø. Modulen sender ingen elevhendelser og legger ingen i kø.

### Kontroll i utviklingsmiljøet

- Hele nettlesersuiten med 144 tester bestod i Chromium på desktop og emulert mobil. Ny kjøring av 20 målrettede tester bestod etter siste endring i Modbus-modellen. De dekker alle kapitler, kilder, bankstruktur, numeriske fasiter, de varierte oppgavetypene, trekk, lokalt lagret mestring, eksport/import, simulatorenes hovedforløp og alle fire feil i avsluttende oppdrag.
- De 12 eksisterende server- og mottakstestene er grønne. Lærertilbakemelding er prøvd med syntetiske kommentarer i lokal server og minnelager.
- 40 nettlesertester bestod i en separat prøvesammenslåing med prosess og PID-lab (`8240e4d`) etter at begge modulkortene var kombinert på forsiden. Prøvesammenslåingen gjaldt appen. De felles dokumentene samordnes ved integrasjon.
- Visuell kontroll er gjort på desktop og emulert mobil ned til 320 CSS-piksler med Modbus-trafikk, registerstatus og en øvingsoppgave med hint. Fysisk mobil, skolebenk og godkjenning i ordinært utgivelsesløp gjenstår.
