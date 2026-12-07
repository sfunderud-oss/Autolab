# Felles læringsmotor

Sider kan bruke vanlige CSS- og JavaScript-filer med relative stier på GitHub Pages. Last `learn.css` før modulens stiler og `feedback.css` etter dem. Last `learn-ui.js`, `learn-questions.js` og `learn-quiz.js` i den rekkefølgen før modulkoden. Innholdssider kan også laste `learn-lesson.js` etter `learn-ui.js`. Sider som lagrer lokal progresjon bruker `learn-store.js`.

## Oppgaver og mestring

`AutoLabQuestions.defineQuestion` tar feltene `id`, `topic`, `level`, `prompt`, `answer`, `unit`, `choices`, `explanation`, `hint` og `source`. Bruk en unik, stabil ID innen modulen. For talloppgaver er `answer` tallverdien. For flervalg er `choices` en tekstliste og `answer` indeksen fra null for riktig alternativ. `hint` kan ha `text`, `formula` og `symbols` som symbol- og forklaringspar. Oppgi `title`, `url` og gjerne `reference` i `source` når spørsmålet har en egen kilde. `legacyQuestion` tilpasser eksisterende oppgaver uten å endre bankene.

Bruk `AutoLabQuiz.createQuiz` med feltene for tall, valg og knapper i fagmodulens quiz. Måleteknikk og motor viser to konfigurasjoner av det samme skjemaet. `AutoLabQuestions.prepareQuestion` klargjør ett øvingsspørsmål. `AutoLabQuiz.createMastery(questions, quiz.answerText)` klargjør valgene for en hel test og gir neste oppgave via `current`, telleren via `position` og gjennomgangen via `responses`. Send `position` til `quiz.render` i en aktiv mestringstest for å skjule øvingshandlingene. Send gyldige svar fra `quiz.read` til `accept`, og bruk returverdien til å åpne gjennomgangen når alle svar er avgitt.

Velg spørsmål og antall i modulen. De eksisterende modulene beholder ti spørsmål og sine egne trekkeregler. Bruk `recordMastery` og `AutoLabStore` ved avsluttet test. Modulen oppgir lagringsnøkkel og standardverdier, og eldre verdier flettes inn i de eksisterende kapitlene. Moduler med aktiv profil oppgir også profilnøkkel.

## Lærestoff og aktiviteter

`AutoLabLesson.renderLesson(root, chapter, options)` viser `title`, `objectives`, `introduction` og kapittelets `blocks` i oppgitt rekkefølge. Legg sikkerhetsblokker foran praktiske aktiviteter. Oppgi kilder i `sources`, med `title`, `url` og `reference` for dokumentnummer, utgave, side eller avsnitt.

| Blokk | Felt |
| --- | --- |
| `text` eller `safety` | `title`, `paragraphs` og eventuelt `bullets` eller `disclosure: true` |
| `figure` | `title`, `src`, `alt` og `caption` |
| `activity` | `title`, `activity`, `mode`, `config`, eventuelt `instructions` og `prompts` |
| `task` | `title`, `instructions` og eventuelt `prompts` |

`activity` viser til en funksjon i `options.activities`. Funksjonen monterer elementene i mottatt beholder og får `signal`, `mode`, `config` og `readResponses()`. Bruk `signal` når lyttere registreres. Returner en oppryddingsfunksjon ved behov, for eksempel for å stoppe en tidtaker. Både kapittelbytte i samme beholder og eksplisitt avmontering avslutter aktiviteten. Modulens aktivitetskode eier simulatortilstanden og kan bruke `mode` med verdiene `guided`, `free` og `independent` for veiledet trening, fri utforsking og selvstendig anvendelse.

Bruk `predict`, `observe`, `explain` og `apply` i `prompts`. Forutsigelsen kommer før simulatoren. Svarfeltene for observasjon, forklaring og anvendelse kommer etter. Arbeidsnotatene er midlertidige i den åpne aktiviteten. Når `questions` og `options.startAssessment` er oppgitt, vises en knapp som sender oppgavene til modulens felles quizflyt før kildelisten.

[Playwright-eksemplet](tests/lesson.spec.js) viser montering av en modell, tastaturbetjening, arbeidsoppdrag, oppstart av mestringstest og opprydding ved kapittelbytte. Pilotens faginnhold og modellspesifikke krav er beskrevet i [FREKVENS.md](FREKVENS.md).

## Lokal profil og TEST-hendelser

Last `profile.js`, `data-config.js` og `telemetry.js` i den rekkefølgen. Monter `AutoLabProfile.mount` øverst med `onChange` for å laste riktig progresjon og `allowSwitch` for å håndtere en pågående test. `AutoLabStore.scopedKey` gir en nøkkel per UUID. `readProfileProgress` støtter migrering fra eksisterende initialnøkler ved behov.

Gi `AutoLabData` en kontekst med `module`, `chapter`, `concept` og eventuelt `level`. `attempt` mottar en oppgave med stabil `id`, eventuelt en mer presis `concept`, og et boolsk svarutfall. Bruk `completeTest` én gang etter fullført mestring. Pass en funksjon som registrerer en aktivitet til `renderLesson` som `completeActivity` der eleven skal kunne registrere egen fullføring. Behold identifikatorer ved redaksjonelle endringer. Bruk en eksplisitt `activityId` hvis flere aktiviteter bruker samme modell i ett kapittel. `track` kan kalles med en funksjon som returnerer fagkontekst mens eleven arbeider. Kall `checkpoint` ved kapittelbytte. Testmottaket godtar kun godkjente modul- og kapittel-ID-er, så utvid tabellen `MODULES` i mottaket når nye moduler eller kapitler legges til. Se [dataveiledningen](DATA.md).
