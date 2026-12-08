# Prosessinstrumentering og regulering

Åpne [prosessmodulen](prosess.html) fra AutoLab-forsiden. Eleven begynner med tankens massebalanse og arbeider seg gjennom måleprinsipper, signalbehandling, regulering og feilsøking. Hvert kapittel har et industribehov, læringsmål, et gjennomregnet eksempel eller en demonstrasjon, spørsmål før og etter simulering, et selvstendig oppdrag, øving, mestring og kilder. Læreplanfeltet viser hvilken del av automatiseringssystemer kapitlet trener. Mestringstesten bruker ti spørsmål i de nye kapitlene. Piloten beholder de opprinnelige spørsmålene og ID-ene. [Kompetansemål og vurdering for VG2 automatisering](https://www.udir.no/lk20/aut02-03)

## Kapittelrekkefølge og lagring

| Kapittel eleven ser | Kapittel-ID og lenke |
| --- | --- |
| 1 Grunnleggende prosessforståelse | [k2](prosess.html#kapittel-2) |
| 2 Temperaturmåling | [k5](prosess.html#kapittel-5) |
| 3 Trykkmåling | [k6](prosess.html#kapittel-6) |
| 4 Nivåmåling | [k7](prosess.html#kapittel-7) |
| 5 Mengdemåling | [k8](prosess.html#kapittel-8) |
| 6 Transmittere og 4–20 mA | [k1](prosess.html#kapittel-1) |
| 7 Kalibrering og skalering | [k9](prosess.html#kapittel-9) |
| 8 P&ID og instrumentsymboler | [k10](prosess.html#kapittel-10) |
| 9 Åpen og lukket reguleringssløyfe | [k11](prosess.html#kapittel-11) |
| 10 P-, PI- og PID-regulering | [k3](prosess.html#kapittel-3) |
| 11 Reguleringsventiler og pådragsorganer | [k12](prosess.html#kapittel-12) |
| 12 Systematisk feilsøking | [k4](prosess.html#kapittel-4) |
| 13 Avsluttende industrioppgave | [k13](prosess.html#kapittel-13) |

Undervisningsrekkefølgen styrer overskrifter og neste kapittel. Den stabile ID-en styrer direkte lenker, oppgave-ID, aktivitet og lagring. Den eksisterende nøkkelen `autolab.prosess.v02` og profilvarianten brukes også for k5–k13. Begge nåværende mottak validerer bare k1–k4. Disse fire sender fortsatt de samme hendelsene i konfigurert TEST- eller sentralmodus. De nye kapitlene bruker lokal mestringslagring. Aktivitetsnotater og arbeidsloggen ligger i den åpne siden. Sentral rapportering for k5–k13 krever en separat utvidelse av mottakene.

## Beregningsgrunnlag til lærergjennomgang

Alle verdiene i tabellen er konstruerte kontrollpunkter. Bruk produktdokumentasjonen og skolens godkjente oppsett til praktiske prøver.

| Modell | Modellforutsetning og kontrollpunkt |
| --- | --- |
| Tankbalanse | 0,02 m² tverrsnitt og 1 s steglengde. 2 L netto gir 0,10 m stigning. Tre steg fra 1 m gir 1,30 m. |
| Temperatur | Lineær Pt100 fra 100 Ω ved 0 °C med 0,385 Ω/°C. Førsteordens føler med 5 s tidskonstant gir 20 °C + 60 °C × (1 − e⁻¹) ≈ 57,93 °C ved 5 s, tilsvarende omtrent 122,30 Ω. Veggmodellen har 15 s tidskonstant og får 80 % av temperaturøkningen over romtemperaturen som sluttverdi. |
| Trykk | 250 kPa absolutt minus 101,3 kPa atmosfære gir 148,7 kPa(g). A på 250 og B på 270 kPa absolutt gir −20 kPa differansetrykk. |
| Nivå | ρ × 9,81 m/s² × 2 m gir 19,62 kPa for vann ved 1 000 kg/m³. Lukket tank med 30 kPa(g) i gassrommet gir 49,62 kPa(g) ved bunnen. Olje ved 800 kg/m³ gir 15,696 kPa differanse og 1,60 m med vannskalering. |
| Mengde | 40 m³/h × √(25/100) = 20 m³/h ved 25 kPa. Den lineære feiltolkningen gir 10 m³/h. Begge viser 40 m³/h ved full skala. Modellen forutsetter uendret geometri og tetthet. |
| 4–20 mA | 2 m i området 0–4 m gir 4 + 16 × 0,5 = 12 mA. Samme strøm gir 4 m når bare PLS-området settes til 0–8 m. 0 mA ved brudd er øvingens avviksmodell. |
| Kalibrering | Referansene −20, 5, 30, 55 og 80 °C tilsvarer 4, 8, 12, 16 og 20 mA. Førverdiene har +0,32 mA nullfeil og +0,32 mA ekstra ved topp. −0,32 mA på hver justering gir nominell verdi på alle fem punkter. |
| Åpen sløyfe og P/PI/PID | Prosessen beveger seg 20 % mot pådrag minus forstyrrelse per sekund. Manuelt 40 % pådrag, 10 % forstyrrelse og startverdi 40 % gir 38 % etter 1 s. PID med standardverdier gir 46,80 % etter sitt første steg fra start. Neste steg gir D-bidrag −6,8 prosentpoeng ved 1 s D-forsterkning. D virker på målingen og er ufiltrert i øvingen. |
| Ventil | Referanse 60 m³/h ved fullt pådrag og 100 kPa. Lineær 50 % stilling gir 30 m³/h. Ved 25 kPa blir det 15 m³/h. Øvingens likeprosentlige tilnærming bruker (25ˣ − 1) / 24 for en relativ stilling x. Ved 50 % stilling og 25 kPa gir den 5 m³/h. |
| Industrioppgave | Tverrsnitt 0,10 m² og fem sekunders tidssteg. 40 % manuelt pådrag gir 4 L/s. Ved 6 L/s utløp synker nivået 0,10 m per steg. PI beregnes med 40 % grunnpådrag, P-forsterkning 60 prosentpoeng per meter og I-forsterkning 2 prosentpoeng per meter og sekund. Pådraget er begrenset til 0–100 %. |

## Lærergjennomgang

Bruk skiftrapporten i kapittel 13 som grunnlag for fagsamtale. Se etter en begrunnet hypotese, riktig skille mellom referanse, strøm og vist nivå, før- og etterdata fra de samme målepunktene og resultater mot akseptkriteriene ved begge laster. En elev kan gjennomføre og en medelev kan bruke rapporten til å gjenta prøven. Sammenlign deretter måleområder, instrumentvalg, ventilens feilstilling og regulatorens parametere med skolens utstyr før en godkjent praktisk økt.

[Automatiske prosessprøver](tests/prosess.spec.js) dekker stabil navigasjon, tidligere resultater, mestring, beregningspunktene, syntetiske feilsaker og hele arbeidsordren. De kjøres med Chromium på desktop og emulert mobil. Fysisk instrumentering og verkstedgjennomføring hører til lærergjennomgangen. En samlet referanseliste ligger ved slutten av kapittel 13, i tillegg til kildene i hvert kapittel.
