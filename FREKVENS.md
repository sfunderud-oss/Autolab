# Frekvensomformere – kravspesifikasjon
## Mål og omfang
VG2 automatisering. Generell forståelse og praktisk overføring til verkstedet. Omron MX2 er ett eget kapittel, ikke hele modulen. Første leveranse: tre pilotkapitler (2, 3, 7), øvrige kapitler planlegges, ikke vis tomme kapitler som ferdige.
## Plan
1. Bruksområder
2. Motorlære: frekvens, poler, synkront turtall, sakking
3. Virkemåte: likeretter, DC-mellomkrets, vekselretter, PWM
4. Motorregulering: U/f, moment, effekt, felt
5. Tilkobling og EMC
6. Parametrering og motordata
7. Omron MX2 – praktisk betjening
8. PLS-styring: digitale signaler, 0–10 V, 4–20 mA
9. Last og energi
10. Sikkerhet
11. Feilsøking
12. Helhetlig arbeidsoppdrag
## Pilotkrav
- Motorlære: interaktiv frekvens/poltall/sakking-modell, vis n_s=120f/p (p er antall poler), n=n_s(1-s) (s som desimaltall). Skill faktisk og synkront turtall. Vis modellens begrensninger, la eleven forutsi og forklare.
- Virkemåte: interaktiv blokkmodell med inngang AC, likeretter, mellomkrets og PWM-utgang. Skill pulsspenning, grunnkomponent og motorstrøm. Forklar energiflyt, ikke presenter idealiserte kurver som målinger.
- MX2: veiledet paneltrening, fri utforskning og selvstendig oppdrag. Fungerende knapper, display, status, meny, parameterendring/lagring, lokal start/stopp, referanse og ramper. Knapper, menysekvens, koder, verdier og begrensninger skal verifiseres mot riktig Omron-manual før de presenteres som modellspesifikke. Eksakt skolevariant er ikke avklart; merk prototypen tydelig og ikke gjett variantspesifikke detaljer. Innhent modellnummer og bilde før endelig panelgodkjenning. Ikke likestill STOP/RESET eller STO med sikker elektrisk frakobling. Ingen tilkobling til fysisk utstyr.
## Pedagogikk og brukeropplevelse
Læringsmål, industrielt behov, forklaring, illustrasjon, utforskning, veiledet oppdrag, selvstendig anvendelse, kort mestringstest. Simulatorer integrert i lærestoffet. Bruk oppgavespesifikke hint, symbolforklaring, senkede indekser, enheter, mobilvennlig navigasjon. Sikkerhetsmomenter introduseres før praktiske aktiviteter, ikke bare i kapittel 10. Referanser sist, med dokumentnummer/utgave og side eller avsnitt. Bruk produsentens dokumentasjon og egne illustrasjoner. Merk forenklinger.
## Teknisk og aksept
Arbeid på develop, les AGENTS.md og PEDAGOGIKK.md. Kontroller status på regresjonstester og felles læringsmotor før implementering. Ikke lag en tredje kopi av quizmotoren; gjenbruk eksisterende felles funksjoner eller avklar avhengighet før større ombygging. Ingen ekte elevdata, ingen endring av main. Test desktop/mobil, tastatur, navigasjon, simulatorgrenser, fasit, lagring og regresjon i eksisterende moduler. Dokumenter hva som faktisk er testet. Pilot godkjennes faglig og praktisk før resterende kapitler utvikles.
