# Design-Runde, Baustein B2: Erklären (Wortschatz und ⓘ)

**Stand:** 2. November 2026, vom Projektinitiator freigegeben. Die Wortliste hat er mit „joa“ bestätigt, den ⓘ-Entwurf mit „so wie du meinst“, also einschließlich der Infokästen in B2. B2 ist ein Paket mit zwei Teilen und einem PR: zuerst der Wortschatz, dann das ⓘ. Die ⓘ-Texte verwenden schon die neuen Begriffe.

**Grundlage:** Bestandsaufnahme vom 31.10. (Muster M1 und M4 Familie, M1 und M6 Leitung), Rohdaten lokal unter `.superpowers/brainstorm/design-runde/befunde-familie.md` und `befunde-leitung.md`.

**Ziel:**
- Jedes Ding hat genau einen Namen, und jeder Name meint genau ein Ding.
- Jeder Fachbegriff und jedes Kurzwort lässt sich mit einem Tipp erklären.
- Lange Infokästen verschwinden hinter einem ⓘ.
- Abläufe ändern sich nicht.

**Gilt weiter:**
- „wird protokolliert“ steht nirgends in der Oberfläche (Entscheidung 17.10.). Der Befund F-36 und das Muster M8 der Leitung entfallen deshalb.
- B1-Tokens, keine hüpfenden Knöpfe, Touch-Ziele mindestens 44 px, kompakt und bildhaft.

## Teil 1: Wortschatz

### 1.1 Begriffsdatei `apps/web/src/lib/wortschatz.ts`

Eine Datei mit allen festen Bezeichnungen, die an mehr als einer Stelle vorkommen bzw. eine Erklärung haben.

**Aufbau:**
- Jeder Eintrag hat einen Schlüssel, einen `name` und optional eine `erklaerung`.
- Die `erklaerung` besteht aus 1–3 Sätzen Alltagssprache.
- Optional kommt `pruefen: true` dazu. Das heißt: Der Text ist ein Entwurf und muss von der Jungschar fachlich geprüft werden.

**Wer liest daraus:**
- die Navigation (`lib/navigation.ts`)
- die Seitentitel der betroffenen Seiten
- die Knöpfe aus §1.2
- alle ⓘ-Dialoge

Einmalige Texte, also Fließtext auf genau einer Seite, bleiben in der Seite.

**Eine Hilfsfunktion** liefert die Liste aller Einträge mit `pruefen: true`. Sie ist die Prüfliste für die Jungschar und wird nur im Test benutzt, nicht in der Oberfläche.

### 1.2 Verbindliche Wortliste

| Ding | Name überall | bisher |
|---|---|---|
| ins Konto kommen | **Einloggen** / **Ausloggen**, Seite `/einloggen` | „Anmelden“, `/anmelden` |
| Kind per Code ins Konto aufnehmen | **Kind hinzufügen**, Untertitel „mit Code der Gruppenleitung“ | „Kind anmelden“ |
| Kind für Ausflug, Lager usw. eintragen | **anmelden** / **abmelden** | bleibt |
| Startseite | **Start** (Handy und PC) | PC: „Übersicht“ |
| Aktionen-Bereich | **Aktionen** (Navigation Handy und PC, Bereichskarte, Seitentitel der Leitung) | „Aktionen & Anmeldungen“, Titel „Anmeldungen“ |
| Hilfe-Knopf und Hilfe-Seite | **Hilfe & Schutz** (Knopf, Navigation, Seitentitel, `<title>`, Link auf der Login-Seite) | „Hilfe“ bzw. „Hilfe & Kinderschutz“ |
| Mini-Dienst bestätigen | **Zusagen**, danach „✓ Zugesagt“ mit „Rückgängig“; auf Start „Mini-Dienst zusagen“ | „Bin da“, „Mini-Dienst bestätigen“ |
| Minis-Seite der Leitung | **Minis-Dienstplan** (Karte im Leitungsraum und Seitentitel) | Karte „Minis“, Titel „Dienstplan“ |
| was ein Kind darf (Allein heim, Privatauto, Kleingruppe, Rad, Schwimmen, Erste Hilfe) | **Erlaubnisse** | teils „Einwilligungen“ |
| Datenschutz-Zustimmungen (Fotos F1–F7, Datenverarbeitung) | **Einwilligungen** | bleibt, nur sauber getrennt von den Erlaubnissen |
| Stammblatt-Abschnitte | Die Sprungmarken heißen wie die Abschnitte: **Notfallkarte**, **Hinweis für die Leitung**, **Abenteuer-Pass** | „Notfall“, „Hinweis“, „Pass“ |
| Anrede bei Jugendlichen und Mitgliedern | immer **du** (z. B. Abholung: „Niemand eingetragen: Du gehst allein oder deine Eltern holen dich.“) | teils „ihr“ |
| Jahreswechsel bei Minis | **neues Jahr** | „neues Jungscharjahr“ |

**Weitere Regeln:**
- **Alte Login-Adresse:** `/anmelden` leitet auf `/einloggen` um, damit alte Links und Lesezeichen gehen. `freieSeiten` und der Login-Schutz kennen beide Pfade.
- **Fundstellen:** Wo der Umsetzer weitere Stellen findet, die einen der Begriffe aus der Tabelle anders nennen, stellt er sie mit um und listet sie im Report.
- **Keine neuen Begriffe:** Begriffe, die nicht in der Tabelle stehen, werden nicht umbenannt.
- **Namen der Testpersonen:** Die Rollen-Etiketten (Elternteil, Leiter*in …) bleiben.

## Teil 2: ⓘ-Erklärung

### 2.1 Baustein `apps/web/src/lib/components/Erklaerung.svelte`

**Knopf:**
- Ein kleines „ⓘ“ steht direkt hinter einem Begriff bzw. Kartentitel.
- Die Trefferfläche ist 44 × 44 px, das sichtbare Zeichen bleibt klein.
- `aria-label` „Was heißt ‚{Name}‘?“, ohne Rahmen und Fläche. Die Farbe ist `--akzent`.
- Beim Überfahren erscheint `--akzent-hell` als Kreis, ohne `transform`.

**Dialog:**
- Der Dialog ist ein natives `<dialog>` mit `showModal()`, in derselben Optik wie `Bestaetigung.svelte`: Radius groß, Innenabstand `--abstand-5`, Titel `--text-h2`.
- **Inhalt:**
  - Titel ist der `name`.
  - Darunter steht die `erklaerung` als Fließtext.
  - Optional folgt ein Snippet für reicheren Inhalt, z. B. die Farblegende des Kalenders.
  - Unten steht ein Knopf „Verstanden“ (`Knopf`, Variante haupt).
- **Schließen:** über „Verstanden“, Esc oder einen Tipp auf den Hintergrund. Danach liegt der Fokus wieder auf dem auslösenden Element.

**Schnittstelle:**
- Entweder ein Schlüssel aus `wortschatz.ts` oder `titel` plus `text`, für zusammengesetzte Sätze wie bei den Erlaubnis-Kacheln mit Kindnamen.
- Optional `children` für reicheren Inhalt.
- Optional ein eigener Auslöser (Snippet bzw. Steuerung über `offen`), damit Chips und Kacheln den Dialog selbst öffnen können, ohne zusätzliches ⓘ.

**Wiederverwendung:** Teilen sich `Bestaetigung` und `Erklaerung` Dialog-Rahmen und Styles, darf der Umsetzer einen gemeinsamen Rahmen herauslösen. Pflicht ist das nicht, die Optik muss aber gleich sein.

### 2.2 Bestehende ⓘ umstellen

Die drei aufklappenden ⓘ werden auf `Erklaerung` umgestellt:
- „Ursprungs-Admin“ in `verwaltung/LeitungVerwalten.svelte`
- `meinkind/ElternInformiert.svelte`
- das ⓘ im Stammblatt (`routes/leitung/gruppe/[kind]/+page.svelte`)

Die Texte bleiben inhaltlich gleich und wandern nach `wortschatz.ts`.

### 2.3 Wo ⓘ hinkommt

**Familie** (Befunde in Klammern):
1. **Erlaubnisse:**
   - „Erlaubnisse ⓘ“ am Kartentitel, mit allgemeiner Erklärung.
   - Jede Kachel ist antippbar und öffnet einen Dialog mit einem ganzen Satz, z. B. „Lena darf bei Aktionen in einer Kleingruppe ohne Leiter*in unterwegs sein (z. B. Rätselrallye).“ (F-30, L-17)
   - Ja/Nein ändern bleibt, wo und wie es heute ist.
   - Alle sechs Sätze bekommen `pruefen`.
2. **Minis:**
   - Die Dienst-Chips (Leuchter, Schiffchen, Weihrauchfass usw.) sind antippbar und öffnen den Eintrag aus „Was ist was?“.
   - Der Reiter „Was ist was?“ entfällt. Stattdessen steht ein ⓘ am Seitentitel „Minis“, dessen Dialog alle Dienste auflistet. (F-22)
   - Die Texte bekommen `pruefen`.
3. **Kalender:** „Farben ⓘ“ neben dem Umschalter Liste/Monat, der Dialog zeigt die Gruppenfarben-Legende mit `GruppenPunkt`. Die Legende unter dem Monatsraster bleibt. (F-13)
4. **Kind hinzufügen:**
   - Platzhalter „z. B. FUCHS-4821“.
   - Darunter „Den Code bekommst du von der Gruppenleitung ⓘ“. (F-40)
5. **Einloggen:** „Passkey ⓘ“ mit dem Text „Einloggen mit Fingerabdruck, Gesichtserkennung oder Handy-PIN statt Passwort“. (F-08)
6. **Hinweis für die Leitung:** ⓘ am Titel: wozu er da ist, wer ihn sieht und dass man widersprechen kann. Die Karte selbst bleibt, ein Ausblenden der leeren Karte gehört zu B3. (F-33)
7. **Eltern informiert halten bzw. „Was sehen deine Eltern?“:** ⓘ erklärt „Alles“ und „Nur Zustimmungen“ in Alltagssprache. (F-59, F-60)
8. **Hilfe & Schutz, 147 Rat auf Draht:** ⓘ bzw. Unterzeile „rund um die Uhr, anonym, kostenlos“. Der Block wird nicht wie ein Anruf-Knopf gestaltet, Anrufen bleibt bewusst nicht möglich. (F-46)

**Leitung:**

9. **Vorschlag machen:** ⓘ bzw. Unterzeile „den Eltern eine Änderung vorschlagen“. (L-22)
10. **Küche:** „Allergen-Codes ⓘ“ erklärt die Buchstaben, ohne die Abkürzung „LMIV“ unerklärt stehen zu lassen. Der Infokasten am Seitenende entfällt. (L-35)
11. **Verwaltung, Rollen:** ⓘ bei der Rolle mit Einträgen für GL (Gruppenleitung), Verantwortliche*r, Admin und Ursprungs-Admin. Beim Admin steht dabei, was nur Admins dürfen (wiederherstellen, Admins ändern). Wo das ⋯-Menü fehlt, erklärt das ⓘ, warum. (L-43, L-44, L-52)
12. **Anfragen:** „Trennen ⓘ“ und „Einer Gruppe zuordnen ⓘ“. (L-45)
13. **Papierkorb:** „Wiederherstellen kann nur der Admin“ steht im ⓘ statt als eigener Satz. (L-48)
14. **Protokoll:** Die Kennzeichnung „Heikel“ bekommt ein ⓘ: „markiert Einträge, die besonders sensible Daten betreffen, kein Fehlverhalten“. Ob die Optik des Stempels ruhiger wird, entscheidet B3 bzw. Rework 2.0. (L-49)

**Lange Infokästen werden zum ⓘ am Titel:**

15. **Fundbüro:** Der Datenschutz-Kasten wandert ins ⓘ am Seitentitel. (F-52)
16. **Galerie:** „So schützen wir die Fotos“ wandert ins ⓘ am Seitentitel. (F-53)
17. **Leitungsraum:** Der Kasten „Datenschutz im Leitungsbereich“ wandert ins ⓘ am Seitentitel. „(Phase 2)“ und Testsätze fallen dabei weg. (L-09)
18. **Testhinweise:**
    - Die über die Seiten verstreuten Sätze „Testversion …“/„Testdaten …“ werden durch ein einziges Badge „Testdaten ⓘ“ im Kopf ersetzt: in `KopfleisteHandy` und in der Seitenleiste am PC. Das Badge öffnet `TestdatenHinweis` als Dialog. (F-07)
    - **Ausnahmen, die bleiben:**
      - der Rollen-Schalter
      - die Testpersonen-Auswahl beim Einloggen
      - Hinweise, ohne die eine Testfunktion unverständlich wäre (z. B. „Code/Link ist erfunden“ direkt an einem Code-Feld). Diese werden kurz gehalten.
    - Der Umsetzer listet jeden entfernten bzw. behaltenen Testsatz im Report.

**Weitere Stellen:** Der Umsetzer darf weitere ⓘ setzen, wenn ein Kurzwort ohne Vorwissen unverständlich ist. Er listet sie im Report. Er setzt aber kein ⓘ an Selbstverständliches, höchstens eines je Begriff und Ansicht.

### 2.4 Texte

- **Ton:** Alle Erklärungen formuliert der Umsetzer in Alltagssprache für Eltern ohne Technik-Erfahrung bzw. für Jugendliche, mit höchstens drei Sätzen.
- **Fachlich prüfen:** Was die Jungschar bzw. die Pfarre fachlich verantwortet, bekommt `pruefen: true`: Erlaubnis-Sätze, Mini-Dienste, Rollenrechte und der Hinweis für die Leitung.
- **Doku:** Die Prüfliste kommt als eigener Abschnitt „Texte fachlich prüfen“ in `docs/archiv/verlauf/design-runde.md` (nicht in die Datenschutz-Prüfliste, die ist für den Datenschutzreferenten), damit sie am Ende mit der Jungschar durchgegangen wird.

## Nicht in B2

Diese Punkte gehören zu B3:
- Listenzeilen
- Dialoge statt offener Formulare
- Reiter am Handy, mit Ausnahme des wegfallenden Reiters „Was ist was?“
- leere Karten ausblenden

Außerdem nicht in B2:
- inhaltliche Änderungen an Abläufen
- die Optik des Protokoll-Stempels
- das Ausblenden der Sprungmarken im Stammblatt (L-21 sieht das vor, das ist aber B3; B2 benennt sie nur um)

## Tests

- **Wortschatz:**
  - Unit-Test für `wortschatz.ts`: jeder Eintrag hat einen nicht leeren `name`, jede `erklaerung` hat höchstens drei Sätze, die Prüfliste liefert die markierten Einträge.
  - Navigation Handy und PC: dieselben Labels für Start und Aktionen.
- **`Erklaerung`:** Komponententest für die folgenden Punkte:
  - öffnet per Klick und Tastatur
  - Titel und Text kommen aus dem Wortschatz
  - schließt mit „Verstanden“ und Esc
  - Fokus kehrt zurück
  - `aria-label` stimmt
  - Trefferfläche mindestens 44 px
- **Umbenennungen:**
  - Bestehende Tests werden auf die neuen Begriffe angepasst, und zwar nur in den Texten. Jede Anpassung ist im Report begründet.
  - Ein E2E-Test prüft: `/anmelden` leitet auf `/einloggen` um, und Einloggen klappt.
- **ⓘ-Stellen:** E2E für mindestens Erlaubnis-Kachel, Minis-Chip, Kalender-Farben und Testdaten-Badge (öffnen, Text sichtbar, schließen).
- **Sichtprüfung:**
  - Handy 390 px und PC: Start, Kalender, Minis, Stammblatt (Familie und Leitung), Einloggen, Leitungsraum, Verwaltung, Galerie und ein offener ⓘ-Dialog.
  - Am PC in Brave.
  - Vorher/nachher-Screenshots in den SDD-Ordner.
