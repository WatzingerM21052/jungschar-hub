# Verlauf: Design-Runde

Gemeinsame Design- und Struktur-Runde über alle Seiten, nach den Funktionspaketen. Wünsche des Projektinitiators vom 19.10.: mehr Dialoge, ⓘ-Erklärungen und Icon-Knöpfe statt großer Knöpfe, jede Bezeichnung ohne Vorwissen verständlich, kompakter, jugend- und elternfreundlich. Den aktuellen Stand zeigt [STAND.md](../STAND.md).

## Bestandsaufnahme (31. Oktober 2026)

- Screenshots aller Seiten je Rolle (abgemeldet, Eltern, Jugend, Mitglied, GL Katrin, Verantwortliche Theresa, Admin Johanna), Handy 390 px und PC 1440 px, ausgewertet von zwei Prüfern gegen die Wünsche.
- Ergebnis: 112 Befunde (14 hoch, 60 mittel, 38 klein), F-… für Familie, Jugend und Werkzeuge, L-… für Leitung und Verwaltung. Übersicht als privates Artifact „Design-Runde Jungschar-Hub“, Rohdaten lokal unter `.superpowers/brainstorm/design-runde/`.
- Acht gemeinsame Bausteine: ⓘ-Erklärung im Dialog, kompakte Listenzeile, Dialoge statt offener Formulare, ein Wortschatz („anmelden“ heißt heute dreierlei), klarer Stand pro Kind, Leeres und Doppeltes weglassen, ein Farb- und Icon-System, Seitenkopf und Reiter am Handy.
- Korrigiert: Beide Prüfer schlugen einen Hinweis „wird protokolliert“ vor. Der soll nach der Entscheidung vom 17.10. nirgends stehen, diese Vorschläge entfallen (F-36, L-15, L-51; teilweise L-09, L-36, L-47).
- Reihenfolge: D1 Widersprüche, D2 Fotos, Bausteine, Bereiche (zuerst Familie).

## D1: Widersprüche und Zelt-Icon (31. Oktober 2026)

Spezifikation `docs/superpowers/specs/2026-10-31-design-runde-d1-widersprueche-design.md`, Plan `docs/superpowers/plans/2026-10-31-design-d1-widersprueche.md`.
- „Aktionen“ hat ein Zelt mit Boden, Eingang und Wimpel statt des Dreiecks, das wie ein Warndreieck wirkte. ⚠ steht nur noch für Allergien: in der Kinderliste mit sichtbarem „Allergie“, im Stammblatt als „⚠ Allergie: Schalenfrüchte“ mit Sprung zur (zugeklappten) Notfallkarte.
- Aktionen zeigen den Stand je eigenem Kind („✓ Lena angemeldet“); nach Anmeldeschluss gibt es kein Formular mehr. Angemeldet heißt: Kalendertermin mit `aktionId` und dem Kind in `fuer` (`angemeldeteKinder`).
- Minis: vergangene Dienste eingeklappt unter „Vergangen (n)“ ohne Knöpfe, vergangene Tauschgesuche ausgeblendet, Reiter „Dienste von {Vorname}“ bzw. „Dienste unserer Kinder“; mehrere eigene Mini-Kinder werden durchgängig berücksichtigt (Auswahl „Wer übernimmt?“).
- „Bitte erledigen“: „Notfallkarte von {Vorname} ausfüllen“ ganz vorne. „Freiwillig“ zeigt nur Aktionen mit offener Anmeldung, bei denen noch ein eigenes Kind fehlt.
- Startdaten: zusätzliche, voll besetzte Gottesdienste (15.11., 29.11., 13.12.) und ein Tauschgesuch, damit es für jeden Stichtag kommende Dienste gibt.
- Offen für später: Die Minis-Reiter laufen am Handy etwas früher über (Baustein „Reiter am Handy“). Ob die Auswahl „Wer übernimmt?“ so bleibt, klärt die Bausteine-Runde.

## D2: Fotos (1. November 2026)

Spezifikation `docs/superpowers/specs/2026-11-01-design-runde-d2-fotos-design.md`, Plan `docs/superpowers/plans/2026-11-01-design-d2-fotos.md`. Entscheidungen 31.10./1.11., damit ist Issue #44 entschieden.
- F1–F6 wie im Konzept plus F7 „… auch für alle Familien der Jungschar“. Voraussetzungen: F2–F7 nur mit F1, F7 nur mit F2, F6 nur mit F1 und einem von F3–F5; Abwählen von F1 widerruft alles Abhängige.
- Datenmodell: `einwilligung.fotoSeiten` mit Eltern- und eigener Seite, Widerrufsdatum je Punkt; `fotos`/`fotosSelbst`/`erlaubnisse.fotos` sind entfallen, alte Startdaten wurden zu F1 + F2 übernommen. Regeln in `lib/verwaltung/fotos.ts` (`fotosWirksam`, `fotosZusammenfassung`, `darfInAlbum`).
- Wirksam: unter 14 bzw. ohne eigenes Konto die Eltern-Seite, 14–17 je Punkt nur, was beide angekreuzt haben, ab 18 mit eigenem Konto die eigene Seite.
- Oberfläche: eine Zeile „Fotos“ mit Zusammenfassung im Stammblatt, Ändern im Dialog (Hauptschalter, abhängige Punkte gesperrt, bei 14–17 „Eltern · du → gilt“), Rückgängig. Die Erlaubnis „Fotos“ und die Foto-Karte in den Einstellungen sind weg, die Leitung sieht dieselbe Zusammenfassung, Papier-Erklärungen erfassen F1–F7.
- Galerie: drei Stufen „Nur wer dabei war“ (F2), „Alle Familien der Jungschar“ (F7), „Öffentlich“ (F4).


## D2b: Foto-Vergleich als Icons (1. November 2026)

Wunsch des Projektinitiators: kompakter und bildhafter statt Textketten.
- Im Foto-Dialog bei 14–17 zeigt jeder Punkt ein Kind- und ein Erwachsenen-Symbol mit Haken oder Kreuz (`FotoSeitenZeichen.svelte`) statt „Eltern: ja · du: nein → gilt: nein“. Der volle Satz bleibt für Screenreader am Schalter.
- Zeilenfarbe: grün = gilt; rot = mindestens eine Seite ja, aber der Punkt gilt nicht (Uneinigkeit, auch F6 bei verschiedenen Orten); neutral = beide nein oder eine Seite fehlt („?“). Entscheidung: rot nur bei Uneinigkeit, damit nicht fast alles rot ist.
- Neue Tokens `--erfolg`, `--erfolg-flaeche`, `--erfolg-rand`.
- Allgemeiner Grundsatz ab jetzt: Wichtiges kompakt und bildhaft (Symbol + Farbe) statt Textketten, nicht zu viel auf einmal.
- Design-Bericht (Ist-Stand nach D2, Farbpalette, alle Seiten): privates Artifact „Design-Bericht Jungschar-Hub“ (https://claude.ai/artifact/MbZc4FPigF5UUSztvjEWvJ), Rohtexte lokal unter `.superpowers/brainstorm/design-bericht/`.

## Bausteine: Reihenfolge und B1 freigegeben (1./2. November 2026)

- Reihenfolge: B1 Grundlagen → B2 Erklären (ⓘ, Wortschatz) → B3 Kompakt (Listenzeile, Dialoge, Reiter am Handy), danach die Bereiche.
- B1 Grundlagen am 2.11. freigegeben, Spezifikation `docs/superpowers/specs/2026-11-02-design-runde-b1-grundlagen-design.md`, Plan `docs/superpowers/plans/2026-11-02-design-b1-grundlagen.md`. Grundlage sind die Ist-Werte aus dem Design-Bericht (z. B. 11 Radien, 8 Abschnittsgrößen, 3 Grüntöne, Füchse in zwei Farben, ungenutzte Abstands-Tokens).
- Der Projektinitiator kündigt ein detaillierteres „Design Rework 2.0“ an.

## B1: Grundlagen (2. November 2026)

Spezifikation `docs/superpowers/specs/2026-11-02-design-runde-b1-grundlagen-design.md`, Plan `docs/superpowers/plans/2026-11-02-design-b1-grundlagen.md`. Die App sieht gleich aus, nur ruhiger und einheitlicher; Inhalte und Abläufe bleiben.
- **Farben:** ein Grün (`--erfolg*`) und ein Rot (`--warnung*`, `--warnung-dunkel`) für Status, Gelb für „fast voll“ als `--hinweis-flaeche`/`--hinweis-text`. Gruppenfarben als Tokens über `lib/gruppenFarben.ts` (Terminzeile, Kalender-Punkt `GruppenPunkt.svelte`, Legende): Füchse `#c8611c`, Wichtel Petrol, Adler `#3566b8`, Minis Ocker, Pfarre Wappen-Grün, Aktion `#7d8807` Oliv-Limette (Gold `#c79400` hatte nur 2,7:1, das dunklere `#a88300` war als Punkt kaum von Minis-Ocker zu unterscheiden; Entscheidung 2.11. nach Farbmuster, ΔE00 zu Ocker 18), sonst `#7b8a8c`. Alle mindestens 3:1 gegen Weiß, nur als Rand bzw. Punkt genutzt. Neu angelegte Gruppen bekommen `--gruppe-sonst` (Funktion bleibt rein, alle freien Farbtöne sind belegt).
- **Kinder und Avatare:** eigene Kinderpalette Violett/Pink/Dunkeltürkis. Avatare: Eltern `--akzent`, Leitung `--farbe-ocker-dunkel`, Verantwortliche `--farbe-petrol-900`, Jugend/Mitglied `--farbe-kind-1`, Admin `--farbe-kind-3` (nicht mehr Rot). `--navigation-leise` statt `#8fc3c7`, Schrift auf Akzent über `--akzent-text`.
- **Formen, Schrift, Abstände:** Radien `--radius-gross` 26 / `-mittel` 16 / `-klein` 8 / `-pille` plus Kreis (`--radius-karte` entfällt). Schriftstufen `--text-h2` 22 (Serif), `--text-h3` 17, `--text-klein` 13, `--text-etikett` 12, `--text-ueberzeile` 12/0.08em; `--schrift-hand` entfällt. Abstände auf die Skala 4/8/12/16/22/32, bei Gleichstand abgerundet (kompakt); Karten innen 16, Dialog 22. 14-px-Text hat keine Stufe und blieb.
- **Knöpfe:** 44 px, Hover/Aktiv je Variante als Farbänderung ohne Bewegung; Infos schicken, Termine planen und Abzeichen vergeben nutzen `Knopf.svelte`. Felder 44 px.
- **Seitenkopf:** Die Überzeile „LEITUNGSRAUM“/„VERWALTUNG“ über dem Rücklink entfällt. Im Stammblatt heißt der Rücklink „← Gruppe {Name}“ und führt über `?gruppe=<id>#kinder` zur ersten sichtbaren Gruppe des Kindes (Rückfall „← Leitungsraum“). Kinder ohne Gruppe zeigen „ohne Gruppe“ im Untertitel, weil die Überzeile wegfiel.
- **Entschieden nach B1 (2.11.):** Aktion umgefärbt (siehe oben), Admin-Avatar Dunkeltürkis bestätigt, FilterChips und Umschalter (heute 40 px) kommen in B3 auf 44 px. Hinweis für B3 bzw. Rework: Gruppen-Marken in der Terminzeile sind neutral, nicht in Gruppenfarbe.

## B2: Erklären (2. November 2026)

Spezifikation `docs/superpowers/specs/2026-11-02-design-runde-b2-erklaeren-design.md`, Plan `docs/superpowers/plans/2026-11-02-design-b2-erklaeren.md`.
- **Wortschatz:** `lib/wortschatz.ts` ist die eine Quelle für feste Bezeichnungen und Erklärtexte (Navigation, Seitentitel, Knöpfe, alle ⓘ). Entschieden: Konto **Einloggen/Ausloggen** (Seite `/einloggen`, `/anmelden` leitet um), **Kind hinzufügen** (per Code), Aktionen behalten **anmelden/abmelden**; **Start** und **Aktionen** auf Handy und PC gleich; **Hilfe & Schutz**; Mini-Dienst **Zusagen** → „✓ Zugesagt · Rückgängig“; Leitung **Minis-Dienstplan**; **Erlaubnisse** (was ein Kind darf) getrennt von **Einwilligungen** (Datenschutz); Sprungmarken heißen wie die Abschnitte; Jugendliche immer per du; „neues Gruppenjahr“.
- **ⓘ-Baustein** `lib/components/Erklaerung.svelte`: natives `<dialog>` in der Optik von `Bestaetigung`, 44-px-Trefferfläche, `aria-label` „Was heißt „…“?“, Fokus kehrt zurück. Chips und Kacheln können den Dialog selbst öffnen. Die drei alten aufklappenden ⓘ sind umgestellt.
- **Eingesetzt:** Erlaubnisse (Titel und jede Kachel mit ganzem Satz und Vornamen), Minis-Dienste (Reiter „Was ist was?“ entfällt, ⓘ am Titel), Kalender „Farben ⓘ“, Code beim Kind hinzufügen, Passkey, Hinweis für die Leitung, „Was sehen deine Eltern?“, Allergen-Codes, Rollen in der Verwaltung, Anfragen (Trennen, ohne Gruppe), Papierkorb, „Nur heikle Aktionen“. „Vorschlag machen“ und 147 haben eine Unterzeile statt ⓘ; das 147-Schild ist weiß mit rotem Rand, damit es nicht wie ein Anruf-Knopf wirkt.
- **Infokästen und Testhinweise:** Fundbüro, Galerie und Leitungsraum zeigen ihren Datenschutz-Text im ⓘ am Titel. Verstreute Testsätze sind einem Badge „Testdaten ⓘ“ im Kopf gewichen (Handy unter dem Namen, PC in der Seitenleiste). Behalten wurden Testsätze direkt an Funktionen (Passwortfelder, Uploads, Codes/Links, Mail-Ankündigungen, Galerie-Platzhalter) sowie Rollen-Schalter und Testpersonen-Auswahl.
- **Geparkt (B3 bzw. Rework 2.0):** ⓘ im `<summary>` einmal mit Screenreader prüfen; „Anmeldung abschicken“ auf „Kind hinzufügen“ uneinheitlich; Fokus-Rückgabe unter Safari/iOS nach Antippen; ungenutzte Texte `einwilligungen`/`kindHinzufuegen`; Minis-Dialog am Handy lang; Optik des 147-Schilds.
- **Widerspruch zum Design Rework 2.0** (Brief §12.1): Der digitale Minis-Plan soll künftig keine liturgischen Aufgaben (Leuchter, Weihrauch …) mehr einteilen. Die Dienst-ⓘ sind bis dahin harmlos und fallen mit dem Umbau der Minis weg bzw. wandern in eine reine Erklärseite. Im Profilmenü des Briefs steht „Abmelden“, B2 sagt „Ausloggen“ (Entscheidung 2.11.); beim Rework klären.

### Texte fachlich prüfen (mit der Jungschar, vor dem Echtbetrieb)

In `lib/wortschatz.ts` mit `pruefen: true` markiert (Liste im Test über `zuPruefen()`):
- Erlaubnisse: allgemeine Erklärung und die sechs Sätze (Allein heimgehen, Mitfahren im Privatauto, Kleingruppe ohne Leitung, Mit dem Rad, Schwimmen, Zecken/Pflaster/Sonnencreme)
- Minis: Leuchter, Kreuz, Weihrauchfass, Schiffchen, Kredenz, Ambo (siehe Widerspruch zum Rework)
- Rollen: GL, Verantwortliche*r, Admin, Ursprungs-Admin, „Datenschutz im Leitungsbereich“
- Hinweis für die Leitung, Trennen (Volljährige ohne Konto), Papierkorb
