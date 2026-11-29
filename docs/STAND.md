# Projektstand & Übergabe

**Stand:** 17. November 2026 · `main` = live · **Rework 2.0: Phase 2 (P0–P5) und Phase 3 (P6–P13) fertig, P9 Minis komplett (P9a #125, P9b #126), dazu P9c Minis-Katalog und Kirchenjahr (#128) samt Polish-Runde P9c2 (#132) und P9e Familien-Grundlagen (#133) mit P9e2 Offline und PWA-Grundgerüst. [Designbild](design-rework-2.0/designbild.md) am 17.11. freigegeben. Als Nächstes: Designpakete D1 bis D5 (§8 dort), dann P9f Leitung-Grundlagen, dann D6; danach Phase 5 Qualitätssicherung (siehe §0)**

Dieses Dokument ist der Einstieg für jede neue Arbeitssitzung: Was gibt es, wie läuft es, worauf muss man achten, was kommt als Nächstes. Was in früheren Paketen im Detail gebaut und entschieden wurde, steht im [Verlauf](verlauf/). Einen Überblick über alle Dokumente gibt [docs/README.md](README.md).

---

## 0. ⚠️ Hier weitermachen (Übergabe 13. November 2026)

**Designbild freigegeben (17. November 2026):** Das [Designbild](design-rework-2.0/designbild.md) gilt. Entschieden (§9 dort): Bühne, eine Kartenform und eine Grafikserie; für die Minis liturgische Geräte und neutrale Motive gemischt; in der Anwesenheit ein Foto, wenn die Einwilligung es erlaubt, sonst Anfangsbuchstaben (Prüfliste F5); Reihenfolge D1 Bausteine → D2 Vignetten → D3 Minis Familien → D4 Minis Leitung → D5 Anwesenheit → P9f → D6 übrige Seiten. Entwurfsfläche: <https://claude.ai/artifact/KSZ6JzshkSYPAZTRBd3vzW>.

- **D1 Bausteine (#136, 17.11.):**
  - Neu sind `Buehne`, `Datumsmarke` (Töne nach Kirchenjahr), `Namensmarke` mit gemeinsamem `MarkenKreis` (ein Foto-Prop ist vorbereitet, aber noch nicht gesetzt) und `Zeile`. Dazu kommen der Token `--abstand-karten`, die Klassen `.stapel-*` und helle Liturgie-Flächen mit Kontrasttest.
  - Angeglichen wurden `Leer` (Karte), `Bestaetigung` (480 px, am Handy als Blatt, Hauptknopf oben) und `InfoBox` (vier Töne mit Icon).
  - Die nicht verlinkte Musterseite `/muster` zeigt alle Bausteine. [Spezifikation](superpowers/specs/2026-11-17-rework-d1-bausteine-design.md).
  - **Offen:** `Meldungen` braucht eine Meldungsart, bevor sie ein Häkchen bekommt.
- **D2 Vignetten** (läuft): [Spezifikation](superpowers/specs/2026-11-17-rework-d2-vignetten-design.md).
- **P9f1 Minis Leitung (18.11., Branch `feat/rework-p9f1-minis-leitung`, aufgesetzt auf D4 #139):** „Wer war da?“ für Leitung (Bitte erledigen, Plan) und eingeteilten Obermini (auf `/minis`, binnen 7 Tagen), Gerechtigkeit im Reiter „Minis“ (Dienste in 12 Monaten mit Wort), bis zu drei Vertretungsvorschläge beim Eintragen, Suche „Wann ist … dran?“ im Plan. Prüfliste L13. [Spezifikation](superpowers/specs/2026-11-17-rework-p9f1-minis-leitung-design.md). Merge wartet wie #139 bis #141 auf die CI (Billing). Danach P9f2 (Dienst-Börse, Ferien, Abschied, Proben, Gewand).
- **P9f2a Minis-Extras (18.–20.11., Branch `feat/rework-p9f2a-minis-extras`, aufgesetzt auf P9f1 #142):** Dienst-Börse für Extra-Dienste (Hochzeit, Taufe, Begräbnis, Andacht, Sonstiges) mit Notiz und Parte/Anhang (3 Tage nach dem Dienst nicht mehr lesbar), Familien melden sich im Reiter „Gesucht“ (vorher „Vertretung“) mit „Ich kann“, die Leitung bestätigt in „Bitte erledigen“; Proben und Mini-Stunden mit „Kommt“/„Kommt nicht“ je Kind auf `/minis`, Abschnitt „Extra-Dienste & Proben“ mit Dialogen zum Eintragen, Ansetzen, Bearbeiten und Absagen im Reiter „Heute“; bestätigte Extra-Dienste zählen in der Gerechtigkeit und kommen mit den Proben in die Kalender-Datei. Prüfliste L14. [Spezifikation](superpowers/specs/2026-11-18-rework-p9f2a-minis-extras-design.md). Merge wartet wie #139 bis #142 auf die CI (Billing). Danach P9f2b (Ferien, Abschied, Gewand).
- **P9f2b Minis (20.–21.11., Branch `feat/rework-p9f2b-minis`, aufgesetzt auf P9f2a #143):**
  - **Block 0, Seiten neu aufgeteilt:** schmaler Kopf auf beiden Minis-Seiten; Leitung „Heute“ in zwei Spalten („Bitte erledigen“ kompakt und „Diese Woche“ links, Zeitleiste „Demnächst“ mit Gruppe „Später“ rechts); Familie „Meine Wochen“ mit „Bitte antworten“, „Nächste Dienstwoche“, „Danach“ und Gesucht-Hinweis; „Meine Minis“ mit Chips und Dialogen statt „Mehr“ (eigenes Konto: „Mein Dienst“); feste Dialog-Größen klein/mittel/groß.
  - **Gewand:** Gewandgröße je Mini mit „wird zu klein“ und Erledigen in „Bitte erledigen“, Karte „Vor dem Dienst“ mit einstellbarem Text (bis zum letzten Gottesdienst der Woche, auch bei Vertretung).
  - **Ferien:** OÖ-Schulferien 2025/26 und 2026/27 (BMB, abgerufen 21.11.2026; 2027/28 ist noch nicht veröffentlicht, die Karte warnt) mit Pflege durch die Leitung, Ferien-Abfrage an die Familien mit Frist und Erinnern, Marke „Ferien“ und gerechtere Team-Reihenfolge in Ferienwochen (nur das Startteam dreht).
  - **Abschied:** melden (Familie oder Kind selbst, dann Glocke an die Eltern), nachfragen, bestätigen und verabschieden mit Folgen (Vertretungen „zurückgenommen“ statt gelöscht), Ehemalige und „Kommt zurück“, Dankesblatt (A4) unter `/minis/danke/[kind]`.
  - **Verlauf je Mini** (`/minis/verlauf/[kind]`, `/leitung/minis/verlauf/[kind]`) mit Filter, Suche und Druck; ersetzt den Dialog „Vergangene Wochen“. „Kind löschen“ nimmt die Minis-Daten mit in den Papierkorb (Art. 17).
  - Prüfliste L15 ergänzt, L16 neu. [Spezifikation](superpowers/specs/2026-11-20-rework-p9f2b-minis-design.md), [Plan](superpowers/plans/2026-11-20-rework-p9f2b-minis.md).
  - **Rundgang-Fragen (beantwortet 21.11.):** ~~(1) Semester-Sonntage vor/nach Mo–Sa-Ferien~~ → die Familie wählt selbst (Häkchen Sonntag davor/danach, kommt mit #145); ~~(2) Eltern-Glocke, wenn das Kind den Abschied selbst meldet~~ → bleibt; ~~(3) Zähler für Extra- und Gewand-Meldungen in Leitungsraum und Glocke~~ → mit F1; ~~(4) Layout/„Weitere Aktionen: {Name}“~~ → bleibt so.
  - **Gesamt-Review-Fixes (21.11.):** „Kind löschen“ meldet eine wieder gesuchte Vertretung per Glocke und nimmt die eigenen Abschieds-/Gewand-Glocken mit in den Papierkorb; „Rückgängig“ nach dem Abschied geht nicht mehr, sobald jemand die neue Vertretung übernommen hat; An-/Abmelden („Ansicht wechseln“) schließt alle Meldungen; die Ferien-Abfrage fragt keine Minis, die vor Ferienbeginn aufhören.
  - **Nachschliff #145 (Branch `feat/rework-p9f2c-nachschliff`, Stand 22.11.):** Teil A fertig und gepusht (bis 35bee61): Auswahlfeld statt `datalist` (Gewand, Termine, Katalog), Gewandgröße als Freitext mit Vorschlägen, „Abwesenheit eintragen“ statt „Kann nicht eintragen“, Sortierung Obermini → Minis → Neulinge (`lib/minis/sortierung.ts`), Ferien-Häkchen „auch Sonntag davor/danach“. Das „Ich kann nicht“ je Gottesdienst (Vertretung) bleibt bewusst. Teil B „mehr Leben“ fertig (f234241…64a3eb5): `Tageshimmel.svelte` (Landschaft fix, Himmel nach lokaler Tageszeit, `lib/tageszeit.ts`), Wochenband/Teamfarben (`lib/minis/wochenband.ts`), lebendige Karten im Leitung-Reiter „Minis“ mit Überblick, Verlauf je Mini als Weg, Familie „Meine Wochen“ auf Glas; Kontrast AA je Tageszeit per Test. Entwürfe K1–K5 im Design-Artifact „Minis – mehr Leben“. Offen: Kontextzeile veraltet bis Neuladen, Profilkarte im Verlauf am Handy lang (Filter einklappbar machen). Nachtrag 22.11.: farbiges 8-Wochen-Band in den Mini-Karten durch Zeile „Zuletzt dran: … · nächster: …“ ersetzt (9cd336a, `lib/minis/zuletzt.ts`). Weitere Wünsche (in #145 kommentiert): Überblick-Leiste klickbar (Namen, Team-Dialog, „Fällt auf“-Dialog), veröffentlichten Plan nachträglich ändern/zurückziehen, Teil C (Tageshimmel auf allen Minis-Seiten, Landschaft mit mehr Tiefe – erst Entwurf), danach Funktions-Check aller Minis-Funktionen mit dem User. **Stand 27.11.: Teil C fertig und vom User freigegeben** (Tageshimmel, Dorf der Leitung, Lagerplatz, Startseite aus `tools/bildwelt/landschaft.mjs`, Fußzeilen-Hügel; Kirche Spitzhelm/Zwiebel bleibt bewusst verschieden). Plan nachträglich ändern (⋯ an künftigen Wochen, Marke „geändert“) und Team verschieben im Team-Dialog fertig. Funktions-Check und Review: Meldung weicht am Handy nach oben aus, wenn sie die gerade geänderte Zeile verdecken würde (`Meldungen.svelte`, ohne Scrollen); Fokus nach „kann nicht“/„Übernehmen“ auf „Zurückziehen“ (`Bestaetigung.fokusZiel`); `minis-dialoge.e2e` mit festem Stichtag; neuer `minis-p9f2c.e2e`. **PR #147** gegen `feat/rework-p9f2b-minis`, nicht mergen. vitest 3016/3016, Playwright grün bis auf Last-Wackler beim Laden. Offen: Brave-Sichtung (Brave zeichnete beim Testen nicht), Druckansichten/Anhang/ICS-Inhalt nur von Hand prüfbar. Spätere Runden: Issue #146.
  - **Umbau-PR (27.11., Branch `refactor/minis-reiter`, aufgesetzt auf #147, nicht mergen):** beide Minis-Seiten ohne Verhaltensänderung in Komponenten zerlegt (`/minis` 2438 → 1585, `/leitung/minis` 1712 → 1142 Zeilen): `BitteErledigen`, `EintragenDialog` (Leitung), `GesuchtReiter`, `VertretungStatus`, `WocheGottesdienste`, `DanachListe`, `AbwesenheitDialog` (Familie). Zustand, der einen Reiterwechsel überstehen muss („+ n weitere“, eingetippte Gewandgrößen, „Wer übernimmt?“, offene Wochen), bleibt in der Seite (`bind:`). Dazu K2 (`miniName` in `lib/minis/namen.ts` statt sechs Kopien), K3 (`MinisSchnappschuss` in `lib/minis/schnappschuss.ts`) und die Team-Nummern im Reiter „Minis“ einmal statt je Karte (`teamsJetzt`). Geprüft mit pixelgleichen Screenshots aller sieben Reiter (390/1440 px) nach jedem Schritt, vitest 3024/3024, Playwright. Als Nächstes: F1.
  - **F1 (27.11., Branch `feat/minis-f1-zaehler`, aufgesetzt auf den Umbau-PR, nicht mergen):** Leitungsraum und Glocke zählen die Minis-Aufgaben aus derselben Liste wie „Bitte erledigen“ auf `/leitung/minis` (`lib/demo/minisErledigen.svelte.ts`). Neue Zeilen neben „Vertretung bestätigen/gesucht“: Wer war da?, Extra-Meldungen, „kann doch nicht“, Gewand zu klein, Abschiede (nicht dringend, nur mit Minis-Verantwortung). Summe = Zahl der Seite per vitest und Playwright. Offen: Die große Zahl im Leitungsraum zählt Zeilen, nicht Sachen (Wer war da? · 2 = eine Zeile); die Bereichskarte „Minis-Dienstplan“ und die Organisation-Vorschau nennen weiter nur Vertretungen.
  - **F3 + F4 (28.11., Branch `feat/minis-f3-f4`, aufgesetzt auf F1, nicht mergen):** F3: Am Vortag „Morgen 14:00: Extra-Dienst · Begräbnis, Pfarrkirche“ bzw. „Morgen 18:00: Probe, Sakristei“ in der Glocke, wenn ein eigenes Kind bestätigt ist bzw. „Kommt“ gesagt hat (Schalter „Am Vortag“, eine Meldung je Termin, ohne frei getippte Titel). F4: Verschiebt die Leitung einen Extra-Dienst, bleiben Meldungen und Bestätigungen; alle bestätigten Kinder werden neu gefragt („Verschoben: … – passt das?“, Passt/Geht nicht wie F7), gemeldete bekommen einen Hinweis. Probe verschoben: Antworten bleiben, eine Glocke an alle Familien mit Antwort. Umkehr und Absagen räumen die Glocken auf.
  - **Entscheidungen 28.11. (Rest Issue #146), Stapel ab #151, nicht mergen:**
    - **#151 Zahl und Ferien:** Die große Zahl im Leitungsraum zählt Sachen (Wer war da? · 2 = 2). Die Minis-Karte zeigt „4 zu erledigen · 1 Vertretung gesucht“. Die OÖ-Ferien rechnet die App jedes Schuljahr selbst nach dem Schulzeitgesetz (voriges, laufendes und nächstes Schuljahr, `lib/minis/ferien.ts`). Die Berechnung stimmt mit den BMB-Werten 2025/26 und 2026/27 genau überein. `npm run ferien:abgleich` ruft die BMB-Seite ab, nur die Jahreszahl in der Adresse ändert sich (`ferientermine_26_27.html`), und nennt Abweichungen. Noch nicht veröffentlichte Jahre (404) werden übersprungen. Später kann das Backend den Abgleich einmal im Jahr laufen lassen.
    - **Sakristei (Branch `feat/sakristei`):** Gewänder mit Nummer, Größe und Zustand, dazu wer welches trägt (`lib/minis/sakristei.ts`, `demo.minisGewaender`). Im Reiter „Minis“ gibt es die Karte „Sakristei“ mit den freien Gewändern je Größe und einen Dialog zum Pflegen. Ausgemustert wird statt gelöscht, Ausgemusterte lassen sich zurückholen. Bei „Gewand wird zu klein“ schlägt die App ein freies Gewand der neuen Größe vor (vorausgewählt). „Erledigt“ gibt es mit, das alte wird wieder frei. Wird ein Kind gelöscht, ist sein Gewand frei; beim Wiederherstellen trägt es es wieder. Nachtrag 28.11.: „Neues Gewand“ und „Ändern“ öffnen einen eigenen Dialog; dort gibt es auch „Löschen“ für aus Versehen Angelegtes (mit Rückgängig).
    - **Urkunde:** `/minis/urkunde/[kind]` für die Anlässe Aufnahme, Jubiläum (Jahre wählbar) und Abschied, in drei Stilen: feierlich-klassisch (Papierton, Ocker-Doppelrahmen, blasser Blätterkranz, Serifen), fröhlich-jugendlich (Wimpelkette, Konfetti, Banner, Stempel) oder „Mit Bild“ (Kirchweg-Szene oben, Wiese unten). Die Jahre beim Jubiläum zählt die App seit der Aufnahme vor (änderbar, 1 bis 99). Das Dankesblatt ist jetzt die Urkunde zum Abschied, mit Stilwahl. Im ⋯-Menü steht „Urkunde drucken“.
    - **Archiv (#153, Branch `feat/archiv`):** Gelöschte und vergangene Termine, zurückgezogene Infos, ausgetragene Fundstücke, vergangene Aktionen und alte Alben stehen jeweils beim Ding selbst in einem aufklappbaren Archiv mit Suche (`lib/demo/archiv.svelte.ts`). Leitung sieht ihre Gruppen, Verwaltung alles, Familien nur Eigenes. Das Kalender-Archiv zeigt genau die vergangenen Termine, die der Kalender mit seinem Filter zeigt.
    - **Fokusringe (28.11.):** Dialoginhalte, Werkzeugleisten, Katalog-Regal und Verlauf schneiden den blauen Fokusring nicht mehr ab (geprüft auf `/minis` und `/leitung/minis`, PC und 390 px).
    - **Rückmeldung je Handlung (#154, Branch `feat/haken-app-weit`):** 40 Szenen statt eines Hakens (`lib/rueckmeldung.ts`, `lib/components/rueckmeldung/*`): Speichern, Senden, Absagen (Zettel reißt), Ablehnen (Stempel), Zusagen (Hand hoch), Kommt nicht (grau, ins Haus), Plan, Schlüssel, Schloss, Kopieren usw. Die Musterseite `/muster` zeigt alle mit Einsatzzweck. Kleine Listenaktionen bleiben bewusst ohne Animation.
    - **Feier, Leerzustände, Laden (#155, Branch `feat/feier-und-leer`, aufgesetzt auf #154):** Konfetti über der Seite bei Plan veröffentlicht, Anmeldung abgeschickt, Abzeichen vergeben (`feiern()` nur im Handler, `lib/feier.svelte.ts`). Kleine Szenen über den Leer-Bildern (`LeerSzene.svelte`, einmal, keine Schleife). PDF-Ladeanzeige im Protokoll. Glocke schwingt, wenn in der Sitzung Neues dazukommt. Belegungsbalken füllt sich. Dazu: Abenteuer-Pass näht auf (Marke „Neu“ mit Glanz), Würfel „Überrasch mich“ in der Spielesammlung, weiches Aufklappen, Kalender blättert mit Bewegung, Leitungsraum-Zahl rollt bei Fortschritt, gleitende Markierung in allen Umschaltern, Abreißkalender auf der Startseite, Login-Auftritt, Anwesenheit „alle da“, Urkunde baut sich auf (nur Bildschirm), Gelesen-Punkte als Welle, Laminat-Glanz auf dem Ausweis. Neu: eigene Fehlerseite `+error.svelte` mit Wegweiser statt „404 Not Found“. Alles ohne Bewegung bei `prefers-reduced-motion`.
    - **Weitere Feinschliff-Runden (#155):** Meldungen gleiten beim Schließen weg, `KlappPfeil` dreht sich überall gleich, Seitenleisten-Einträge blenden gestaffelt ein, `details` und `role="alert"` blenden weich ein, Farbübergänge an allen Links und Knöpfen (`tokens.css`).
    - **Designplan 29.11. (Branch `feat/designplan-szene`, aufgesetzt auf #155, Artifact „Designplan“):** Entscheidungen des Users: Archiv = eigene Seite mit Symbol, Kirche nach der Pfarrkirche Hofkirchen mit Zwiebelhaube, Tageszeit-Grenzen bleiben, Jahreszeiten später in den Einstellungen wählbar, Reihenfolge nach eigenem Ermessen. Umgesetzt:
      - *Minis-Szene:* Kirche neu nach Fotos (ocker, weiße Lisenen, Zwiebelhaube mit Laterne), Kammlinien in allen drei Szenen hinter Bäumen und Gebäuden, Horizont nie mehr abgeschnitten (`.land` Höhe nach Breite).
      - *Archiv:* Seite `/archiv` mit Reitern (Termine, Aktionen, Infos, Galerie, Fundbüro); auf den Seiten nur ein Uhr-Symbol im Seitenkopf (`SeitenKopf archiv="…"`, `ArchivLink`).
      - *Tageszeit überall:* `data-tageszeit` am `<html>` (`lib/tageszeitDokument.ts`), Theme-Ebene in `tokens.css` (`--himmel-ton`, `--szene-ton/-anteil`, `--szene-fenster`, `--szene-gestirn`, als `@property` mit 2 s Übergang). Dorf, Lagerwiese und Startlandschaft färben sich ein, bewusst hell auch nachts. Leitungs-Unterseiten zeigen das Dorf nur als Band (`Kulisse ruhig`). Später: Themes Hell/Dunkel/System ersetzen nur diese Tabelle.
      - *Galerie:* Fotostapel, Jahresgruppen, Sichtbarkeit mit Symbol. *Spielesammlung:* Detailseite `/spiele/[id]` (Material abhaken, Schritte), Karten als Link mit Symbol-Eckdaten. *Fundbüro:* Papier-Anhänger mit „seit X Wochen“. *Aktivitäten:* große Bildkacheln.
      - **Entwurfsrunde 30.11. (Artifact „Entwurfsrunde“), Entscheidungen umgesetzt:** Fundbüro ohne „bald gespendet“ (Fundstücke bleiben, bis sie ausgetragen werden). *Spielesammlung:* erzeugte Stimmungsbilder je Spiel (`SpielBild`: drinnen/draußen/abends, Motiv), Lesezeichen am Gerät (`lib/spiele/merkliste.svelte.ts`, Filter „Gemerkt“), Detailseite randlos-immersiv (`.randlos-oben` in `AppRahmen`, Glasfläche im Bild, Inhalte nebeneinander), „Schritt für Schritt“-Dialog mit Wanderweg (Stationen anklickbar), Wischen, Pfeiltasten, Konfetti am Ende. *Galerie:* Jahresleiste mit den drei neuesten Jahren, ältere per Auswahl; gefächerte Stapel; Sichtbarkeit als Symbol (im ⓘ erklärt), Zustimmungs-Hinweis unter der Auswahl der Leitung; nur ein Album: Platz „Bald hier“; Albumseite `/galerie/[id]` mit Raster und Bildbetrachter (`Bildbetrachter`: jedes Format ganz, kleine Bilder höchstens doppelt so groß, View Transition aus der Kachel, Streifen, Wischen). Mit 45 lokalen Testbildern geprüft (nicht im Repo). *Abenteuer-Pass:* Wanderkarte als Standard (`lib/pass/wanderkarte.ts`, `PassWanderkarte`): Weg vom Beitritt (`dabeiSeit`) bis heute durch die Jahreszeiten mit eigener Landschaft, natürliche, unregelmäßige Übergänge, Abzeichen am Tag ihrer Vergabe mit Sprechblase, Wegweiser zu jeder Jahreszeit; Pass-Heft als Alternative (Seite und Einstellungen, je Gerät); Geschwister über einen Umschalter.
      - Offen für den User: Foto aufnehmen (Backend), Themes Hell/Dunkel/System, später evtl. Pinnwand als zweite Galerie-Ansicht.
      - Stolperfalle: Dev-Server verschluckt ungültiges CSS, erst `npm run build` (lightningcss) bricht ab. Nach CSS-Änderungen bauen.
    - **Offen in diesem Stapel:** Sichtung in Brave durch den User.
  - Merge wartet auf Review (und wie #139 bis #143 auf die CI).

**Durchsicht vom 15. November 2026 (Fable, eigener Arbeitsbaum `M:\FunProjects\JungscharHub-fable`, parallel zu P9c):** Alle Seiten je Testkonto bei 390 und 1440 px aufgenommen und gesichtet (keine Konsolenfehler, kein seitliches Scrollen, überall genau eine Hauptüberschrift). Umgesetzt:

- **Szene auf der Fußzeile** (`Wiesenkulisse.svelte`, `Fusszeile szene`, Auswahl der Seiten in `routes/+layout.svelte`): Auf allen Familienseiten außer der Startseite steht der Lagerplatz am Tag (Hügel, Zelt, Wimpelkette, Wegweiser, Drachen) blass auf der Hügelkante der Fußzeile. Sie steht im Fluss (eigener Platz, nie Text darüber) und ist darum auch am Handy zu sehen. Ohne Szene bleiben Hilfe & Kinderschutz und die Rechtstexte. Die Leitungsseiten behalten ihr Dorf; `/organisation` und die Startseite der Leitung haben es jetzt auch.
- **Übersichtskarten** (`UebersichtKarten.svelte`, `/aktivitaeten`): Farbton je Ziel (Petrol, Ocker, Grün, Gelb; Leitungswerkzeuge wie ihre Kacheln im Leitungsraum), Titel in Serif, Icon-Fläche mit Blatt-Ecke, bis zu drei Spalten.
- **Login-Seite** (zweiter PR): Die Karte steht vor der Landschaft der Startseite (`Landschaft.svelte` in einer eigenen Bühne über der Fußzeile), unten bleibt der Lagerplatz frei, Wortmarke über der Überschrift, helle Fußzeile mit Hügelkante. Die Variante `dunkel` der Fußzeile ist entfernt.
- **Startseite der Leitung:** Knopf mit Unterzeile „Aufgaben, Gruppe und Termine“.
- **Falle (bis 18.11.):** Ein über Verknüpfung geteiltes `node_modules` war älter als `package-lock.json` (vitest 4 statt 5); die Browser-Komponententests liefen damit lokal nicht (`_parentBrowser.spawn is not a function`). Seit 18.11. hat jeder Arbeitsbaum ein eigenes `node_modules` (`npm ci` im Arbeitsbaum, einmal `npx playwright install chromium chromium-headless-shell`); damit laufen vitest samt Browser-Tests und `npm run check` lokal.

**Übergabe 14. November 2026 (Abschluss der Fable-Sitzung):**

- **Fertig und auf `main`:** P6 Startseite (#103), Gesamt-Review mit Maßnahmenplan (#104), Bildwelt als SVG-Serie (#105), P8 Kalender (#106), P7 Leitungsraum (#107), P10 Aktivitäten und Aktionen (#108) samt Allergie-Marke in den Personendetails (#109), Feinschliff Breite/Kalender-Filter/Fußzeile (#110), P11 Familie, Mitglied, Entdecken (#111, siehe unten). **P12a Anwesenheit** (Brief §11.3, [Spezifikation](superpowers/specs/2026-11-13-rework-p12a-gruppe-design.md)): oben „Alle auswählen“/„Alle abwählen“ mit Rückgängig, Zähler „n von m da“, Suche ab 12 Kindern mit „Alle k Treffer auswählen“; neu `alleAbwesend`. Kinderliste, Abzeichen und Aufnehmen blieben unverändert (entsprechen §11.2–§11.5 schon). P13 Profil, Einstellungen, Konto & Sicherheit (#114), Feinschliff 2 (#115). **Damit sind alle Seitenpakete der Phase 3 bis auf P9 Minis auf `main`.** Am 14.11. kamen die P9-Logik, die P9-Entscheidungen und die zweite Fassung der Leitungs-Kulisse dazu (#118).
- **Als Nächstes laut [fable-review.md](design-rework-2.0/fable-review.md) §5:** **P12b Planen** (#116) und **P12c Verwaltung** (#117) sind umgesetzt: Termin-Menü „⋯“ mit „Bearbeiten…“ (Meldung an Familien nur bei Datum/Zeit/Ort, vergangene Termine nur Verwaltung, [Spezifikation](superpowers/specs/2026-11-13-rework-p12b-planen-design.md)); Leitung mit Suche und Rollen-Filter, Anfragen mit Filterleiste samt eigenem Filter „Hinweise“ ([Spezifikation](superpowers/specs/2026-11-13-rework-p12c-verwaltung-design.md)). **Offen:**
  - **P9 Minis:** Alle Fragen sind beantwortet (E-P9-1 bis E-P9-11 in [P9-Entscheidungen](superpowers/specs/2026-11-14-rework-p9-minis-entscheidungen.md)), dazu ist dort der bisherige Papierplan beschrieben (feste Teams, „Minis in Vorbereitung“, Wochen für alle, Feiertage in der Woche). **Die reine Logik steht und ist getestet** (`lib/minis/dienstwochen.ts`: Dienstwoche Sonntag bis Samstag, feste Teams je Plan, die sich abwechseln und je Plan neu gebildet werden, mindestens 5 inklusive Oberminis, Minis in Vorbereitung zusätzlich, Geschwister gemeinsam, Verhinderung, Wochen für alle, Vertretung je Gottesdienst, automatische Ersatz-Meldung). Umgesetzt in P9a (#125) und P9b (#126), siehe unten.
  - **Phase 5 Qualitätssicherung** (Q1 bis Q4 in fable-review.md §5), danach der Datenschutzreferent.
  - **Dependabot:** #112 (hono), #119 (adapter-static) und #91 (undici, wrangler) sind am 14.11. gemergt. #121 (@sveltejs/kit 3.1.1) und #124 (Sammelupdate, Nachfolger von #81/#120/#123) sind am 14.11. gemergt.
  - **P9a Minis (#125, 14./15.11.):** Minis sind Kinder (Kind-IDs), 15 fixe Fantasie-Minis in drei festen Teams, Oberminis, Geschwisterpaar Kofler, 2 in Vorbereitung; Gottesdienste aus dem Kalender (`gottesdienst`/`feiertag`), Weihnachtswoche für alle; Vertretung je Gottesdienst mit Bestätigung, Zeiträume „kann nicht“ mit automatischer Ersatz-Meldung. „Zusagen“ entfällt (E-P9a-1), /minis mit drei Reitern (E-P9a-2), alle Gottesdienste im Kalender, eigene Dienstwoche markiert (E-P9a-5). [Spezifikation](superpowers/specs/2026-11-14-rework-p9a-minis-design.md). Ein neuer Zeitraum lässt bestehende Übernahmen desselben Minis unberührt.
  - **P9b Minis (#126, 15.11.):** /leitung/minis mit vier Reitern (Vertretung · Plan · Neu · Minis). Neuer Plan: Vorschlag mit festen Teams, Mini verschieben (Geschwister gemeinsam), Wochen-Ausnahmen, Hinweise je Woche, Veröffentlichen mit Rückfrage und Glocken-Meldung; Veröffentlichen ist gesperrt, wenn die Teams nicht mehr zu den Minis passen („Erst neu vorschlagen“). Minis pflegen (Obermini, in Vorbereitung, Geschwister von Hand, Zeiträume), Vertretung von Hand (sofort bestätigt), Druckansicht. In Brave gesichtet. [Spezifikation](superpowers/specs/2026-11-15-rework-p9b-minis-design.md). Offen: Reiter „Plan“ misst Hinweise weiter an der Wochengröße statt am Team.
  - **P9c Minis-Katalog und Kirchenjahr (#128, 15./16.11.):** Wunsch des Projektinitiators: „lebendiger, wie unser Papier-Miniplan“. Jeder veröffentlichte Plan ist eine **Ausgabe** mit Titelblatt in der Farbe ihrer Zeit (`lib/minis/kirchenjahr.ts`: Ostern berechnet, Advent bis Pfingsten, Titel automatisch und änderbar, Gruß). Katalog auf /minis und /leitung/minis: Regal, Kompakt-Ansicht (je Gerät gemerkt), Archiv 12 Monate, „Gehe zu“, „Heute“, eigene Wochen hervorgehoben; Vorschau „So sehen es die Familien“ im Reiter „Neu“. Motive und Signet sind Platzhalter. [Spezifikation](superpowers/specs/2026-11-15-rework-p9c-minis-katalog-design.md) mit Entscheidungen E-P9c-1 bis 8.
  - **P9c2 Polish-Runde Minis-Katalog (#132, 16.11.):** Die vorgemerkten Punkte sind umgesetzt. Der Zeitname steht fest unter dem Datum. Der Strich links teilt sich nach Tagen, wenn eine Woche zwei Zeiten hat (`zeitenDerWoche`, z. B. „Advent → Weihnachtszeit“). Die Bedienung steht in einer Zeile: Gehe zu, Heute und ⋯; im ⋯ stehen Ansicht, „Drucken oder als PDF“ und für die Leitung „Titel und Gruß ändern …“ (`MehrMenue` mit Menü-Modus `abschnitte`). Unter dem Plan steht eine vollständige Legende (`KatalogLegende`). „Weitere Wochen“ und „Vergangen“ sind als Aufklapper erkennbar. „Gehe zu“ nennt das Jahr, wenn es nicht das laufende ist. Inhalt: „Mariä Empfängnis“, Christmette am 24.12. um 22 Uhr, „1 Mini“ statt „1 Minis“. [Spezifikation](superpowers/specs/2026-11-16-rework-p9c2-katalog-polish-design.md). **Entschieden (Projektinitiator 16.11.):** Allerseelen behält das ✦, die Legende sagt dafür „Feier- oder Gedenktag“. Rot ist nur noch der Pfingstsonntag, ab Pfingstmontag gilt der Jahreskreis (die Pfingstwoche hat damit einen geteilten Strich). Noch zu prüfen: Bedienzeile bei 390 px auf einem echten iPhone (lange Datumsformate).
  - **P9e Minis: Grundlagen für Familien (16.11.):** Eine gemeinsame Dienst-Karte (`DienstKarte`, Logik `lib/minis/dran.ts`) steht auf der Startseite und oben in „Meine Wochen“. Sie kennt vier Zustände: davor (mit Abstand in Worten, „in 6 Tagen“), läuft (hervorgehoben: „Diese Woche ist Jonas dran“ bzw. „Diese Woche bist du dran“, der nächste Gottesdienst groß), geschafft und keine. Die Glocke erinnert eine Woche vorher und am Vortag jedes eigenen Gottesdienstes (`lib/minis/erinnerung.ts`); beide Erinnerungen sind in den Einstellungen je Konto abschaltbar und standardmäßig an. „In meinen Kalender“ lädt die kommenden eigenen Dienste als `minis-dienste.ics` (`lib/minis/ics.ts`: Europe/Vienna, 60 Minuten, Alarm am Vortag um 18 Uhr, feste UID); derselbe Eintrag steht im ⋯ des Plans. [Spezifikation](superpowers/specs/2026-11-16-rework-p9e-minis-familien-design.md), [Plan](superpowers/plans/2026-11-16-rework-p9e-minis-familien.md). **Entschieden (Projektinitiator 16.11., E-P9e-1 bis -8):** hervorgehobene Karte statt Marke in der Navigation; Erinnerung vorerst nur in der App; in Glocke und Kalenderdatei stehen keine Namen; Wochen „für alle“ zählen wie eine eigene Dienstwoche; maßgeblich ist `dientBei` (ein bestätigt abgegebener Gottesdienst zählt nicht, eine bestätigte Vertretung in fremder Woche zählt als eigener Dienst ohne Hervorhebung). **Offen:** „Plan offline“ kommt als eigenes Paket P9e2 zusammen mit dem PWA-Grundgerüst (#40); Push, E-Mail und Kalender-Abo brauchen das Backend (#38). Der Schalter „Gruppenstunden: am Vortag“ wirkt noch nicht.
  - **P9e2 Plan offline und PWA-Grundgerüst (16.11., #40):** Ein Service Worker (`src/service-worker/index.ts`, Regeln in `lib/pwa/strategie.ts`) speichert das ganze App-Paket (rund 4 MB); danach startet die App ohne Netz, auch der Minis-Plan. Er fasst nur eigene, statische Dateien per GET an. Eine neue Version wartet, bis jemand im Hinweis „Neue Version verfügbar“ auf „Aktualisieren“ klickt (`AktualisierungsHinweis`), nie von selbst. In den Einstellungen steht der Abschnitt „App installieren“ (Knopf, wo der Browser es anbietet, sonst Anleitung; `AppInstallieren`). Ohne Verbindung steht in der Kopfleiste die Marke „Offline“ (`OfflineMarke`). Zustand in `lib/pwa/zustand.svelte.ts`; der Service Worker läuft nur im gebauten Stand, nicht im Dev-Server. In den E2E ist er geblockt, nur `offline.e2e.ts` erlaubt ihn. [Spezifikation](superpowers/specs/2026-11-16-rework-p9e2-offline-pwa-design.md). **Entschieden (Projektinitiator 16.11., E-P9e2-3 bis -5):** Hinweis mit Knopf, Installation in den Einstellungen, Marke in der Kopfleiste. **Offen:** Speicher für echte Server-Daten (#38, Prüfliste P1), Push, Lager-Paket. **Zugesagt:** eigene Sichtungsrunde über alle Seiten (Formen, SVGs, Karten, Positionen, Struktur; Wunsch des Projektinitiators vom 16.11.).
  - **Sichtungsrunde Optik (16.11.):** Alle Seiten je Rolle bei 390 und 1440 px gemessen (Überbreite, überstehende und abgeschnittene Elemente, verzerrte Bilder und Icons, ungleiche Karten) und im Bild durchgesehen, dazu Zwischenbreiten 360 bis 1280 px. Keine Überbreite, keine verzerrten Grafiken. Behoben: Karten der Spielesammlung in einer Reihe gleich hoch mit Knopf unten (solange keine Anleitung offen ist), Bereichskacheln im Leitungsraum gleich hoch, mehr Abstand zwischen Gottesdienst und Knopf in „Meine Wochen“. **Bewusst belassen:** Abenteuer-Pässe so hoch wie ihr Inhalt. **Offene Vorschläge:** Reiter der Gruppenseite am Handy laufen ohne Hinweis aus dem Bild („Aufnehmen“ erst nach Wischen sichtbar); Karte „Einwilligungen und Rechte“ im Stammblatt nutzt am PC nur zwei Drittel der Breite; „Bitte erledigen“ und „Als Nächstes“ im Leitungsraum sind ungleich hoch.
  - **Minis-Ausbau, Reihenfolge (Projektinitiator 15.11.):** erst die Grundfunktion, „später alle Gimmicks“. P9e Familien („Du bist dran“, Erinnerung, .ics, Plan offline), P9f Leitung (Wer war da, Gerechtigkeit, Vertretungsvorschläge, Dienst-Börse, Ferien, Abschied, Proben, Gewand, Suche), P9d Bildwelt und Plakat (Fable: Logo, Minis-Figuren, Motive je Zeit, Plakat mit QR-Code, Kühlschrank-Zettel), danach Extras (Teams mit Patron, Danke-Karte, Mini-Jahr, Mini-Führerschein, Ministranten-ABC, Aufnahme, Urkunden, Ratschen, Sternsinger, Kirchenjahr-Rad, Fotos je Ausgabe, Woche tauschen, Vorlage, Pfarrbrief-Bild). Kein Sommer-Modus. **Polish-Runde zu P9c vorgemerkt** (Projektinitiator: „da muss man noch mehr Verbesserungen betreiben später“): Zeitname mal unter, mal neben dem Datum; Legende ohne „eure Dienstwoche“ und Farbbalken; „Weitere/Vergangen“ in „Meine Wochen“ nicht als aufklappbar erkennbar; rund 230 px Bedienzeilen über dem Regal am Handy; Woche 20.–26.12. violett trotz Christtag; ⋯ über dem Titel bei 390 px; Jahr in der „Gehe zu“-Meldung.
  - Issues am 14.11. aufgeräumt: #21 und #44 geschlossen, #39 und #41 mit Stand-Kommentar. #72 (vitest) bricht die Typprüfung (`vitest/browser` exportiert `page` und `userEvent` nicht mehr so) und braucht eine eigene Durchsicht.
  - **Wunsch des Projektinitiators (14.11.):** Der Hintergrund der Leitungsseiten ist „schon ganz nett, geht aber noch besser“. Die Kulisse hat am 14.11. eine zweite Fassung bekommen (siehe unten); beim nächsten Mal gemeinsam ansehen.
- **Arbeitsordner (seit 18.11.):** alles unter `M:\FunProjects\JungscharHub`: `code\main` (Hauptstand), `code\p6` und `code\doku` (eigene `git worktree`s, je ein eigenes `node_modules`), `design\designbild` (Entwurfsfläche). Nie zwei Sitzungen im selben Arbeitsbaum.
- **Vorschau** für Sichtprüfungen aus dem Arbeitsordner: Port 4176 (`node ../../node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4176 --strictPort` in `apps/web`, am zuverlässigsten über PowerShell `Start-Process`). Nach jedem Build neu starten.

**P13 Profil, Einstellungen, Konto & Sicherheit** (Brief §15, E3, E4, E10; ohne eigene Spezifikation, keine offenen Fragen):

- **Konto & Sicherheit** (`routes/konto`): vier Abschnitte in fester Reihenfolge: Kontodaten (Profilbild, Name, E-Mail), Passwort (ändern, vergessen), Anmeldemethoden (Passkey, zweiter Faktor mit „Pflicht für die Leitung“, dieses Gerät), am Ende abgesetzt „Deine Daten und dein Konto“ (herunterladen, löschen mit 90 Tagen Wiederherstellung nach Brief §15). Aufbau: links, worum es geht, rechts die Karte mit Zeilen.
- **„E-Mail ändern“ als Attrappe** (`konto/EmailAendern.svelte`, E4): Schritt 1 neue Adresse (einfache Prüfung), Schritt 2 „Stimmt diese Adresse?“ mit der Adresse groß und dem Hinweis auf „Das war nicht ich“. Kein Passwortfeld in der Testversion, geändert wird nichts. Alle anderen Knöpfe bleiben deaktiviert.
- **Einstellungen:** derselbe Aufbau (Erklärung links, Karte rechts) statt zwei loser Spalten.
- **Nicht angefasst:** Profil, Anleitung und Feedback (Aufbau stimmig). Verknüpfte Konten fehlen bewusst (Entscheidung 0004 klärt externe Dienste erst mit dem Backend).

**P11 Familie, Mitglied, Entdecken** (ohne eigene Spezifikation, Festlegungen aus [fable-review.md](design-rework-2.0/fable-review.md) §5; keine offenen Fragen):

- **Abenteuer-Pass** (`AbenteuerPass.svelte`): Abzeichen als Stationen an einem Weg über eine kleine Karte, ältestes zuerst. Antippen zeigt Name, Datum und den Erinnerungssatz (`wofuer` aus dem Katalog). **Kein Zähler mehr** („3 Abzeichen“ neben „0 Abzeichen“ war ein Vergleich unter Geschwistern).
- **Fundbüro:** am Handy kompakte Zeilen mit 72-px-Bild statt hoher Kacheln (Seite rund 1300 statt 2300 px hoch), ab 640 px bleiben die Kacheln.
- **Galerie:** große Albumkarten, Cover bis an den Kartenrand, Sichtbarkeit als Marke.
- **Spielesammlung:** Ort, Alter und Dauer als drei kompakte Auswahlfelder in einer Zeile statt drei Chip-Reihen (Review B2); jede Karte zeigt den Ort als kleines Bild (Haus, Baum oder beides). `FilterChips` wird dort nicht mehr verwendet.
- **Schmale Seiten mittig:** `SeitenKopf` hat die Eigenschaft `schmal`; der Rahmen begrenzt dann den ganzen Inhalt auf 840 px und stellt ihn mittig. Gesetzt bei Infos, Neuigkeiten, Anleitung, Impressum, Datenschutz, Nutzungsbedingungen. Für P12/P13 bei Formular- und Textseiten genauso.
- **Nicht angefasst:** „Meine Kinder“ und „Meine Daten“ (Aufbau stimmig; die Kopfzeile des Stammblatts kommt mit P12a). Albumdetail und Bildbetrachter erst mit echten Fotos. Detailseite je Spiel bleibt ein eigenes Vorhaben. Die Spielesammlung ist mit acht Spielen noch nicht gekappt; beim Ausbau „zuerst zwölf, dann alle“ wie bei der Anmeldeliste.

**Feinschliff 2 vom 13.11.** (weitere Rückmeldung des Projektinitiators):

- **Kalender-Sprung:** Ein Klick im Monat neben der Liste springt zum ganzen Tagesabschnitt (vorher zur Überschrift, die unter der Kopfleiste verschwand) und hebt ihn rund zwei Sekunden mit Rahmen und Fläche hervor.
- **„Termine von“ mit klaren Wörtern:** „Minis: Dienste und Proben“, „Pfarre: Gottesdienste und Feste“, „Ausflüge, Lager und Aktionen“ (`filterWort` in `routes/kalender`). Die Marken an den Terminen bleiben kurz (Minis, Pfarre, Aktion).
- **Kulisse der Leitungsseiten** (`leitung/Kulisse.svelte`, eingebunden in `routes/leitung/+layout.svelte`): das Dorf mit Pfarrkirche und Pfarrheim am Abend als blasse Silhouette am unteren Fensterrand, fest hinter dem Inhalt, ohne Bewegung. `AppRahmen` ist dafür eine eigene Ebene (`isolation: isolate`). **Zweite Fassung vom 14.11.:** mehr Tiefe (ferne Berge, Abendsonne mit Schein, Waldsaum), Pfarrkirche mit Zwiebelturm und Uhr, größeres Pfarrheim, Häuser links und rechts, Zaun und Weg im Vordergrund; am PC 300 px hoch. Der Leitungsraum wirkt damit auch auf 1920 px nicht mehr leer.
- **Fußzeile der Startseite:** Die Hügelkante liegt jetzt über dem Boden der Landschaft (vorher dort ausgeblendet, das wirkte wie das alte Design).

**Feinschliff vom 13.11.** (Rückmeldung des Projektinitiators zum Kalender und zum PC-Layout, ohne eigene Spezifikation):

- **Breite am PC:** Der Inhalt ist bis 1440 px breit und in der freien Fläche mittig (`--inhalt-breite` in `AppRahmen.svelte`), vorher 1180 px links. Entscheidung: „breiter und mittig“, dazu keine gestreckten Karten und keine endlos langen Listen.
- **Karten nicht strecken:** Im Leitungsraum ist jede Karte so hoch wie ihr Inhalt (`align-items: start`, `height: 100%` aus `AufgabenKarte` und `AlsNaechstes` entfernt). Als Regel für neue Seiten: Raster mit Karten bekommen `align-items: start`, außer gleich hohe Karten sind gewollt (Aktionskarten).
- **Lange Listen kappen:** Der Kalender zeigt zuerst zehn Tage mit Terminen („Weitere Termine anzeigen“), die Anmeldeliste einer Aktion zwölf Zeilen („Alle 18 anzeigen“; eine Suche zeigt immer alle Treffer).
- **Kalender:** „Termine von“ ist ein kompaktes Auswahlfeld für alle Kontoarten (Familien und Jugendliche wählen aus den Gruppen, die in ihren Terminen vorkommen; es erscheint ab zwei Gruppen). Ab 1200 px steht in der Listenansicht rechts der Monat als klebende Übersicht; ein Klick auf einen Tag springt in der Liste dorthin. `FilterChips` wird im Kalender nicht mehr verwendet.
- **Hinweis für die Familien:** mehrzeiliges Feld, Zeilenumbrüche bleiben erhalten, lange Hinweise brechen in Terminzeile und Startseite um statt aus dem Bildschirm zu ragen.
- **Fußzeile:** gestaltet statt nur eine Linie: Hügelkante, helle Petrol-Fläche von Rand zu Rand, Wortmarke links, Links rechts. Der Rahmen setzt nur `--fuss-rand` und `--fuss-unten`. Auf der Startseite entfällt die Hügelkante (die Landschaft endet mit dem Boden), die Login-Seite hatte bis zum 15.11. eine dunkle Variante (seither die helle, siehe Durchsicht).
- **Vorgemerkt:** Seiten mit schmalem Inhalt (Formulare und Texte mit 640 bis 760 px) stehen im breiten Rahmen weiter links; sie kommen mit ihren Seitenpaketen (P11 bis P13) dran. Weitere lange Listen (Protokoll, Kinderliste, Spielesammlung) dort nach derselben Regel kappen.

**P10 Aktivitäten und Aktionen** ([Spezifikation und Plan](superpowers/specs/2026-11-13-rework-p10-aktionen-design.md)):

- **Entschieden am 13.11.:** Personendetails einer Anmeldung zeigen vollen Namen, Gruppe, Platz und Ernährungsform, **keine Allergien** (die bleiben hinter „Namen für die Küche zeigen“). Die Notfallkarte ist nur über einen Link ins Stammblatt erreichbar, und der erscheint nur, wenn die Leitung das Kind dort sehen darf.
- **`AktionsBild.svelte`:** Titelbild 3:2 auf Karten, 16:9 im Detail (ab 760 px Band 3:1), klein in der Kopfkarte der Leitung.
- **Aktionsdetail:** Anmeldeblock mit Überschrift, am Handy oben der Sprungknopf „Zur Anmeldung“.
- **Leitungsansicht:** anklickbare Zeilen (Platz als Icon, Vorname, Gruppe), Suche ab 15 Anmeldungen, Personendetails als Panel rechts (PC) bzw. Bottom Sheet (`leitung/PersonenDetails.svelte`). Anmeldungen haben jetzt `nachname`, `kindId` (nur bekannte Kinder) und `status`.
- **Vorgemerkt:** Warteliste kommt in den Testdaten nicht vor. Ohne heute gültige Einwilligung in Gesundheitsdaten steht bei der Ernährung „Keine Angabe“; die Küchenübersicht rechnet noch mit dem festen Stichtag der Testdaten (Backend: aktueller Stand). Auf `main` verlangt die Regel, dass alle Review-Anmerkungen (auch die des automatischen Copilot-Reviews) erledigt sind, sonst blockiert der Merge trotz grüner CI. Prüfliste K9. Screenshots in Brave liefen am 13.11. in einen Timeout (Seite selbst reagierte), die PC-Sichtprüfung lief darum mit Playwright bei 1440 px.

**P8 Kalender** ([Spezifikation](superpowers/specs/2026-11-11-rework-p8-kalender-design.md), [Plan](superpowers/plans/2026-11-11-rework-p8-kalender.md)):

- **Terminzeile kompakt** (`TerminZeile.svelte`, wirkt in Kalender, Planen, Leitungsraum und Info-Seite): Zeit links, Titel, darunter Ort und Hinweis mit der Marke in einer gemeinsamen Zeile; „Abgesagt“ steht neben dem Titel. Am Handy rund 60 bis 85 px statt 110 px. Ab 640 px steht die Marke rechts.
- **Tagesüberschriften** mit „Heute“ und „Morgen“ (`tagName` in `lib/kalender.ts`), am Handy kleben sie beim Scrollen unter der Kopfleiste.
- **Monatsansicht** beginnt im Monat des Stichtags mit heute gewählt (vorher fest Oktober 2026 ohne Auswahl). Knopf „Heute“ in anderen Monaten, höchstens vier Punkte je Tag („+2“), ab 1200 px stehen Monat und Termine des Tags nebeneinander.
- **Tests:** `kalender.spec.ts` (Helfer), `termin-zeile.svelte.spec.ts`, `routes/kalender/kalender.svelte.spec.ts`; der E2E-Kalendertest blättert zum Oktober zurück, statt ihn vorauszusetzen.
- **Vorgemerkt:** Mit zwei Kindern bricht die Marke am Handy in eine dritte Zeile um (Zeile dann rund 85 px). Die Liste zeigt weiter nur Termine ab heute; Vergangenes gibt es nur in der Monatsansicht.

**Als Nächstes (Phase 3):** Laut [audit.md §9](design-rework-2.0/audit.md) kommen die Seitengruppen in dieser Reihenfolge: Start/Leitungsraum → Kalender/Aktivitäten/Aktionen → Minis (nach W3/E5) → Familie/Mitglied/Entdecken → Gruppen und Verwaltung → Profil/Sicherheit.

- **P6 Startseite ist erledigt** (siehe unten). Offen aus dem [Fable-Auftrag](design-rework-2.0/fable-auftrag.md) (Probezeitraum bis 14.11.): **B Bildwelt** (die [Art Direction](design-rework-2.0/art-direction.md) steht als Entwurf, das Musterbild braucht die Freigabe des Projektinitiators, Higgsfield-Guthaben 0,52 Credits) und **C Gesamt-Review** (`design-rework-2.0/fable-review.md`).
- **P7 Leitungsraum ist erledigt** (siehe unten). ⚠️ P6 und P7 liefen parallel; beide Sitzungen teilten sich zuerst denselben Ordner; drei P6-Commits landeten dadurch auf `feat/rework-p7-leitungsraum` (Inhalt gleich wie `main` seit #103, beim Einziehen von `main` unkritisch). **Parallele Sitzungen arbeiten jede in einem eigenen Arbeitsbaum** (`git worktree add ../JungscharHub-<paket> <branch>`, `node_modules` per Verknüpfung).
- **Gesamt-Review** (Fable, 11.11.): [fable-review.md](design-rework-2.0/fable-review.md) mit Befunden nach Schwere, dem Maßnahmenplan P7 bis P13, Phase 4 (B1–B4), Phase 5 (Q1–Q4) und fünf Fragen an den Projektinitiator (F1–F5). **Entschieden am 11.11.:** F1 Allergie-Marke in der Kinderliste bleibt (Prüfliste K8), F2 Galerie blendet „Nur wer dabei war“ bei Familien aus (umgesetzt), F3 Bildwelt als SVG, F4 reine Minis-Verantwortliche sehen im Leitungsraum nur Pfarr- und Minis-Termine (**für P7**). F5 (Minis-Generator) ist mit P9b umgesetzt. Die eindeutigen Kleinigkeiten sind umgesetzt (Umschalter scrollt am Handy, Klickziele, zwei Kontraste).
- **Bildwelt (Phase 4) steht als eigene SVG-Serie** (Entscheidung des Projektinitiators vom 11.11.: zuerst professionell als SVG, Higgsfield später mit Abo; im Free-Plan ließ sich nichts erzeugen). 24 Bilder unter `apps/web/static/bilder/`: Titelbilder der Aktionen (Karten und Detail), Album-Cover (Galerie), Leerzustände (`Leer.svelte` mit `bild`: Lagerfeuer, Lichtung, Wegweiser), Aufnäher im Abenteuer-Pass, Gegenstände im Fundbüro. Erzeugt mit `tools/bildwelt/bilder.mjs` und `landschaft.mjs`, zugeordnet in `lib/bilder.ts`, Regeln in [art-direction.md](design-rework-2.0/art-direction.md) §9. Offen: Bilder für die Spielesammlung, Motive rechts auf sehr breiten Startseiten. Der Wegweiser bei „Kein Zugriff“ im Leitungs-Layout ist mit P7 eingebaut.

**P7 Leitungsraum ist erledigt** ([Spezifikation](superpowers/specs/2026-11-10-rework-p7-leitungsraum-design.md), [Plan](superpowers/plans/2026-11-10-rework-p7-leitungsraum.md)):

- **Aufbau:** links die Arbeit, rechts „Die nächsten 7 Tage“ als Agenda nach Tagen (`nachTag`), die ab rund 880 px Inhaltsbreite (Fenster ab etwa 1200 px) daneben steht und unter der Kopfleiste klebt. Schmaler rutscht sie unter die Bereiche, am Handy ist alles einspaltig. Gesteuert über Container-Queries, nicht über die Fensterbreite.
- **„Bitte erledigen“** (`lib/components/leitung/AufgabenKarte.svelte`): große Zahl, „offen · n dringend“, Aufgaben als Pillen mit Kurztext (`kurz` in `lib/leitung.ts`), dringende zuerst mit Punkt, höchstens 6, Rest per „+ n weitere“ aufklappbar. Ohne Aufgaben „Alles erledigt“.
- **„Als Nächstes“** (`AlsNaechstes.svelte`): nächster Termin der eigenen Gruppen, als Link in den Kalender.
- **Bereiche** als Kacheln, höchstens zwei Spalten. Bei GL zugleich Elternteil die Kachel **„Meine Kinder“** („Ben · 1 offen“) statt des alten Abschnitts mit Liste.
- **F4/B10:** Reine Minis-Verantwortliche sehen in der Woche und bei „Als Nächstes“ nur Pfarr- und Minis-Termine (`nurPfarreUndMinis`).
- **B5:** „Kein Zugriff“ im Leitungs-Layout hat eine Hauptüberschrift und den Wegweiser, ebenso der Minis-Plan für GL ohne Minis-Recht.
- **Vorgemerkt:** Die Woche nutzt `TerminZeile`; mit P8 (#106) wird sie automatisch kompakter. Markus' Untertitel lautet weiter „Noch keine Gruppe“. Brave lässt sich nicht unter die Bildschirmbreite verkleinern, Zwischenbreiten deshalb mit Playwright prüfen.

**P6 Startseite ist erledigt** (#103) ([Spezifikation](superpowers/specs/2026-11-10-rework-p6-startseite-design.md), [Plan](superpowers/plans/2026-11-10-rework-p6-startseite.md)):

- **Aufbau nach Brief §6.1** für Eltern, Jugendliche und Mitglieder: Begrüßung, „Nächstes Erlebnis“ (Karte mit Kalenderblatt und Link in den Kalender bzw. Dienstplan), Aufgaben kompakt, Neuigkeiten, „Weitere Erlebnisse“. Die Leitung sieht auf `/` weiter nur den Weg in den Leitungsraum.
- **Aufgaben** (`AufgabenZeile.svelte`): eine Zeile „3 offen · 1 dringend“. Die sortierte Liste öffnet erst auf Klick, am PC als Dialog, am Handy als Bottom Sheet, nie von selbst. Ohne Aufgaben „Alles erledigt“.
- **Neuigkeiten** (`lib/neuigkeiten.ts`, `lib/demo/neuigkeitenJetzt.svelte.ts`): automatisch die neuesten Inhalte der letzten 30 Tage aus Infos der Leitung (nur Eltern-Konten), Aktionen mit offener Anmeldung (neues Feld `ausgeschrieben`) und Alben (neues Feld `veroeffentlicht`). Beide Felder sind wie `startInfos` relativ zum Stichtag (`aktionenAm`, `albenAm`, `zeitVor`). Alle Neuigkeiten stehen auf `/neuigkeiten` (kein eigener Navigationspunkt, „Start“ bleibt aktiv).
- **Weitere Erlebnisse** (`ErlebnisKarten.svelte`, `erlebnisKarten()` in `lib/startseite.ts`): Kacheln je Rolle mit einer Zeile Live-Vorschau. Der Block „Freiwillig“ und die Tauschbörse der Jugendlichen sind entfallen; die Minis-Kachel zeigt „1 sucht eine Vertretung“.
- **Landschaft** (`Landschaft.svelte`, Ebenen in `lib/landschaft.ts`, Bilder in `static/landschaft/`): Himmel, ferne Hügel, Waldrand, Wiese, Lagerplatz mit Zelt, Wegweiser und Feuer, Erdschichten, über die ganze Scrollhöhe. Parallax über CSS Scroll-Timelines ohne JavaScript, bei reduced motion und in Browsern ohne Unterstützung statisch. Die fünf SVG-Ebenen sind eigene Platzhalter, **Phase 4 tauscht nur die Dateien** (und bei Bedarf Höhe und Versatz in `lib/landschaft.ts`).
- **`BottomSheet.svelte`** ist die gemeinsame Sheet-Hülle für Profilmenü, Glocke und Aufgaben-Liste.
- **Entscheidungen** (Plan, E-P6-1 bis E-P6-7): Alben „Nur wer dabei war“ erscheinen bei Familien nicht als Neuigkeit (die Testversion kennt die Teilnahme nicht, Prüfliste K7). Abschnittstitel stehen als Etikett auf Fläche, kein Text direkt auf Hügeln, Wiese oder Boden.
- **Vorgemerkt:**
  - Auf sehr breiten Fenstern (über 1500 px) bleibt rechts neben dem Inhalt freie Wiese. Phase 4 kann dort Motive setzen.
  - Seit 11.11. zeigt auch `/galerie` Familien, Jugendlichen und Mitgliedern nur Alben für alle Familien und öffentliche (Review F2); wer dabei war, entscheidet erst das Backend #38.
  - Der Kinder-Filter „Ansicht für“ wirkt auf nächstes Erlebnis und Aufgaben, nicht auf die Neuigkeiten (bewusst).
  - Die Lucide-Pfade `sparkles` und `circle-check` sind nicht gegen das Paket geprüft.
  - In Komponententests (`vitest-browser-svelte`) schlagen `toHaveTextContent` und `toHaveAttribute` mit regulären Ausdrücken fehl; dort Text bzw. Attribut direkt lesen.
  - Git Bash bricht bei Heredocs mit Backticks ab, auch in Anführungszeichen. Dateien mit Backticks über das Schreibwerkzeug anlegen.

**P5 Glocke ist erledigt** ([Spezifikation](superpowers/specs/2026-11-09-rework-p5-glocke-design.md), [Plan](superpowers/plans/2026-11-09-rework-p5-glocke.md)):

- **Glocke** (`Glocke.svelte`) links neben dem Profilbild, nur ein Punkt bei Ungelesenem, keine Zahl. Am PC ein nicht-modales Panel, am Handy ein Bottom Sheet (aus dem Profilmenü übernommen). Glocke und Profilmenü schließen sich gegenseitig (`lib/shell/ueberlagerung.svelte.ts`).
- **Inhalt:** Filter Alle/Ungelesen plus Auswahlfeld „Art“ (Aufgaben, Infos, Termine & Aktionen, Minis, Anfragen), „Alle als gelesen markieren“, Meldungen älter als 30 Tage fallen weg.
- **Daten:** reine Logik in `lib/meldungen.ts`. Gespeichert in `demo.meldungen` (Terminabsage, Gruppen-Anmeldung bestätigt/abgelehnt, Löschanfrage beantwortet, zwei Startmeldungen), abgeleitet aus „Bitte erledigen“ bzw. Leitungsraum (`lib/demo/aufgabenJetzt.svelte.ts`, gemeinsame Quelle für Startseite, Leitungsraum und Glocke) und aus den Infos.
- **Gelesen je Konto** (`demo.gelesenJe`, Audit R3), das globale `demo.gelesen` ist weg. Aufgaben mit Anzahl gelten nur wieder als ungelesen, wenn die Anzahl steigt. Wer etwas auslöst, bekommt keine Meldung darüber (auch eigene Infos über `GruppenInfo.vonId`).
- **Bewusst nicht:** keine Tausch-Meldung (Tauschanfragen sind offene Gesuche), keine Push-/Mail-Benachrichtigung. Datenschutz-Prüfliste K6.
- **Vorgemerkt:**
  - Rechte von `loeschbaresArchiv`, `ungeseheneMassenHinweise` u. ä. hängen am Bereich (`demo.rolle`); auf Familienseiten kann die Glocke einer GL zugleich Elternteil davon abweichen. Weil die Glocke den Gelesen-Stand verschwundener Aufgaben räumt (`erledigteAufgabenVergessen`), würde so eine Aufgabe nach dem Bereichswechsel wieder als ungelesen erscheinen. In den Demodaten betrifft das niemanden (kein Admin mit Eltern-Konto).
  - Die Anzahl einer Aufgabe kommt aus der ersten Zahl im Text; bei neuen Aufgabentexten darauf achten.
  - Eigene Infos einer GL stehen im Leitungsraum unter „Meine Kinder“ weiter als „Neue Info … lesen“.
  - Lucide-Pfade der neuen Icons sind nicht gegen das Paket geprüft.

**P4 Profilmenü und Footer ist erledigt** ([Spezifikation](superpowers/specs/2026-11-08-rework-p4-profilmenue-footer-design.md), [Plan](superpowers/plans/2026-11-08-rework-p4-profilmenue-footer.md)):

- **Profilmenü** (`ProfilMenue.svelte`) hinter dem Profilbild rechts in der Kopfleiste, am PC als Dropdown (`role="menu"`, Pfeiltasten), am Handy als Bottom Sheet. Kopf mit Name, Kontoart und E-Mail (Demo-Adressen unter `example.org`). Punkte aus `profilMenue()`: Ansicht wechseln (Testversion, Dialog `AnsichtWechseln.svelte` mit `RollenSchalter`), Profil, Einstellungen, Anleitung, Hilfe & Kinderschutz, Feedback & Kontakt, Konto & Sicherheit, Ausloggen.
- **Hilfe & Kinderschutz nur noch im Profilmenü und im Footer** (Entscheidung des Projektinitiators). Herz in der Kopfleiste, Kontoblock der Seitenleiste und Block „Konto & Hilfe“ auf `/mehr` sind weg.
- **Neue Seiten:** `/profil` (mit der Familienkarte aus den Einstellungen), `/konto` (alles deaktiviert, mit Testversions-Hinweis), `/anleitung`, `/feedback` (drei Formulare, „Senden“ verschickt nichts), Platzhalter `/impressum`, `/datenschutz`, `/nutzungsbedingungen`.
- **Footer** (`Fusszeile.svelte`) unter jeder Seite, auch auf `/einloggen`: Anleitung · Hilfe · Impressum · Datenschutz · Nutzungsbedingungen. Diese Seiten sind ohne Login erreichbar (`lib/demo/freieSeiten.ts`), sie zeigen keine Konto-Daten.
- **Review-Fixes:** zweiter Klick aufs Profilbild schließt, Wechsel-Dialog nur einmal im DOM (Prop `fuer`), Menüpunkt zur aktuellen Seite schließt, Esc überall.
- **Vorgemerkt (Kleinpunkte aus dem Review):** Pfeiltasten auf dem Profilbild öffnen das Menü nicht (optional laut APG), keine Scroll-Sperre hinter dem Sheet (wie bei allen Dialogen), keine Schließ-Animation des Sheets, das Feedback-Formular verwirft Text ohne Rückfrage. Die Herkunftsseite beim „Fehler melden“ steht als K5 in der Datenschutz-Prüfliste. Die Wisch-Geste am Sheet ist nicht automatisch getestet.

**P3 Shell PC ist erledigt** (#99, [Spezifikation](superpowers/specs/2026-11-08-rework-p3-shell-pc-design.md), [Plan](superpowers/plans/2026-11-08-rework-p3-shell-pc.md)):

- **Seitenleiste mit drei Zuständen:**
  - Zustände: offen (272 px), Icon-Leiste (72 px) und aus.
  - Umschalten: « und » unten in der Leiste, dazu der Knopf „Navigation“ in der Kopfleiste.
  - Gemerkt wird am Gerät (`lib/shell/leiste.svelte.ts`, `localStorage` `jh.leiste`). Ohne eigene Wahl: ab 1200 px offen, darunter Icon-Leiste.
- **Kategorien aus `pcKategorien()`** in `lib/navigation.ts`: Start bzw. Leitungsraum, Kalender, Aktivitäten, Mein Bereich, Entdecken und Organisation (Werkzeuge nach `leitungsWerkzeuge`).
  - Die Kategorien sind einklappbar und werden gemerkt. Beim Betreten öffnet sich eine Kategorie wieder.
  - Der Kategoriename führt zur Übersicht. Hat eine Kategorie nur einen Punkt, führt er direkt dorthin.
- **Neue Übersichten** `/mein-bereich`, `/entdecken` und `/organisation` mit Karten und Live-Vorschau. Am Handy verlinken die Menü-Kategorietitel sie.
  - `/organisation` prüft die Rechte selbst.
  - Die Verwaltungszahl kommt aus einem gemeinsamen Zähler (`verwaltungAnfragenAnzahl`) und ist im Leitungsraum dieselbe.
- **Navigation am PC und am Handy:**
  - Am PC ist der Leitungsraum nur auf `/leitung` selbst aktiv, die Werkzeuge auf ihren Seiten. Am Handy bleibt er wie in P2 auf allen Leitungsseiten aktiv.
  - Die Kopfleiste klebt jetzt auch am Handy. Die Tab-Reihenfolge ist Kopfleiste, dann Seitenleiste, dann Inhalt.
- **Eigene Icons je Navigationspunkt** (der Test vergleicht die Pfade):
  - Planen `clipboard-list`, Anmeldungen & Küche `chef-hat`, Verwaltung `folder-cog`
  - Meine Kinder `smile`, Meine Daten `id-card`, Entdecken `map`, Konto `circle-user`
- Der Testdaten-Hinweis steht in der PC-Kopfleiste, sobald die Leiste nicht offen ist.
- **Vorgemerkt:**
  - Die Galerie-Vorschau zählt alle Alben (Sichtbarkeit mit Backend #38).
  - Kein Playwright-Projekt zwischen 960 und 1199 px, die Icon-Leiste als Standard läuft dort in keinem E2E-Test.
  - Für die Design-Runde: `chef-hat` für „Anmeldungen & Küche“ steht im Leitungsraum auf der Karte „Aktionen“.

**Davor (7.11.): P2 Shell Handy ist erledigt und live** (#97, [Spezifikation](superpowers/specs/2026-11-07-rework-p2-shell-handy-design.md)):

- Untere Leiste mit 4 Punkten: Start bzw. Leitungsraum · Kalender · Aktivitäten · Menü. „Aktivitäten“ ist auch auf `/aktionen/*` und `/minis` aktiv.
- Neue Seite `/aktivitaeten` (Erweiterung nach Brief §17): zwei Karten Aktionen und Minis mit Vorschau (erste Aktion mit offener Anmeldung, nächster eigener Dienst) und Leitungs-Links nach Recht.
- `/mehr` ist jetzt die Menüseite „Menü“: gruppierte Liste Mein Bereich · Entdecken · Organisation (nur Leitung, gleiche Regel wie die Leitungsraum-Karten) · Konto & Hilfe. Der letzte Block mit Hilfe, Einstellungen, Kontowechsel und Ausloggen gilt nur bis P4.
- Kopfleiste am Handy: Wortmarke und Testdaten-Hinweis, kein Kontoname, rechts der Icon-Knopf Hilfe & Schutz als Platzhalter für Glocke und Profilbild.
- Die Frage aus P2, ob Hilfe & Schutz direkt sichtbar bleibt, ist in P4 entschieden (nur Profilmenü und Footer). Die Handy-Kopfleiste klebt seit P3.
- Brainstorming-Fragen immer mit dem Auswahl-Werkzeug stellen (Pfeiltasten), nicht als Fließtext.

**Davor (6.11.):** P1 Tokens/Icons ist erledigt (#96, [Spezifikation](superpowers/specs/2026-11-06-rework-p1-tokens-icons-design.md)): Lucide-Icons (ISC, Pfade in `lib/icons.ts`), keine Emoji oder Unicode-Zeichen mehr als UI-Icons (Suchtest `lib/icons.spec.ts`), `--radius-knopf`, zwei Schattenstufen, Filter und Umschalter 44 px. Für die Design-Runde vorgemerkt: Das Icon „Erste Hilfe“ (bandage) ist klein schwer zu erkennen. Erledigt sind P0 Rollenfix (#94) und P0b Zusatzrolle „Minis-Verantwortliche“ ([Spezifikation](superpowers/specs/2026-11-06-p0b-minis-verantwortliche-design.md)): Stufe `minis` oder Zusatzrolle, den Plan führen nur Minis-Verantwortliche und die Verwaltung, Testkonten Markus (nur Minis) und Sarah (GL + Minis). Die Fragen aus dem Audit sind am 6.11. entschieden, siehe [audit.md §9](design-rework-2.0/audit.md) (E1–E10: 2FA Pflicht, aber bequem; E-Mail ändern mit Rückfrage-Dialog statt Bestätigungsmail; Minis nur Dienstwochen; Einladungslink mit Direktbeitritt und Grenzen; Footer-Platzhalter; „Ausloggen“ bleibt; Rework vor Backend). Das Audit für Phase 1 ist fertig: [design-rework-2.0/audit.md](design-rework-2.0/audit.md) §1–§8 und [matrix.md](design-rework-2.0/matrix.md) (10 Rollen, alle Routen, wo geprüft, bestehend/§17/neu).

**Wichtige Funde:**

- **Prüfungen fehlen (audit §3.1):**
  - Ohne Rollenprüfung sind `dienstEinteilen`, `tauschBestaetigen`, `uebernahmeAblehnen`, `albumSichtbarkeit` und `fundAustragen`. Jede Leitung ändert damit den Minis-Plan.
  - Ohne Identitätsprüfung sind `tauschAnfragen`, `tauschZurueckziehen`, `uebernehmen` und `dienstZusagen` samt ihren Umkehr-Funktionen.
  - **Behoben mit P0** (Rollen- und Personenprüfung in der Aktion, Negativtests in `minisAktionen.spec.ts` und `zustand.spec.ts`).
- **Widersprüche W1–W7 (audit §6.1):** 2FA, E-Mail ändern ohne Bestätigung, Minis-Aufgaben oder Dienstwochen, Direktbeitritt per Einladungslink, Anmeldung zu Aktionen, Footer-Rechtstexte, Abmelden oder Ausloggen.
- **Offen (audit §7):**
  - Für „Admin ohne Ursprung“ und „eingeteilte GL“ fehlen Testkonten.
- **Paketfolge (audit §9):** P0 Rollenfix → P0b Minis-Verantwortliche → P1 Tokens/Icons → P2 Shell Handy → P3 Shell PC → P4 Profilmenü/Footer → P5 Glocke → Phase 3–5.
- **Quellen:** [docs/design-rework-2.0/](design-rework-2.0/) mit Designbrief (verbindlich), Claude-Auftrag (5 Phasen und unverhandelbare Regeln) und README (Bestandsquellen, bekannte Widersprüche).
- **Phase 1 laut Auftrag:**
  - Repo und Bestandsdokumente lesen. Die Teile A–C liegen lokal unter `.superpowers/brainstorm/design-bericht/` (76 Screenshots in `shots/`, Stand 1.11., vor B1/B2; maßgeblich ist der Code).
  - Eine vollständige Routen-/Feature-/Rollenmatrix anlegen.
  - Bestehendes von Erweiterungen trennen (Brief §17).
  - Die offenen Punkte aus Brief §18 dokumentieren.
  - Einen priorisierten Umsetzungsplan **dem Projektinitiator vorlegen**, bevor umgebaut wird.
- **Arbeitsweise wie bisher:** je Paket Spezifikation, Plan, SDD und Review, eigener Branch, PR, CI, Squash-Merge. Für die Bildwelt (Phase 4) Higgsfield über MCP; zuerst die Art Direction und ein Musterbild, dann die Serie.
- **Danach:** Backend #38 (siehe §5).

**Design-Runde vor dem Rework (31.10.–2.11., fertig, Details im [Verlauf](verlauf/design-runde.md)):**

- **Bestandsaufnahme:** 112 Befunde, als Artifact unter https://claude.ai/artifact/LaEfVDeV6NUk5jrjX8re3G. Rohdaten lokal in `.superpowers/brainstorm/design-runde/`.
- **Design-Bericht:** Ist-Stand vom 1.11., als Artifact unter https://claude.ai/artifact/MbZc4FPigF5UUSztvjEWvJ.
- **D1:** Widersprüche aufgelöst, Zelt-Icon.
- **D2 und D2b:** Fotos F1–F7 im Stammblatt; der Foto-Vergleich wird als Icons gezeigt.
- **B1 Grundlagen:** Tokens, Gruppenfarben (Aktion Oliv-Limette), Radien, Schriftstufen, Knöpfe 44 px, Seitenkopf.
- **B2 Erklären:** `lib/wortschatz.ts` und ⓘ (`Erklaerung.svelte`); Login unter `/einloggen`.
- **Offen aus der Runde (im Rework mitnehmen):**
  - FilterChips und Umschalter von 40 auf 44 px
  - Gruppen-Marken in der Terminzeile neutral
  - geparkte Punkte aus B2, siehe Verlauf
  - die Liste „Texte fachlich prüfen“ (mit der Jungschar)
- **Grundsätze:**
  - kompakt und bildhaft (Symbol und Farbe statt Textketten)
  - „wird protokolliert“ steht nirgends in der Oberfläche

**Davor fertig geworden:**

- **Gruppenleitung zugleich Elternteil** (#79): Katrin (GL Füchse) ist Mutter von Ben. Der Bereich bestimmt die wirkende Rolle (`demo.hauptrolle`, `bereichBetreten`).
- **Gruppen und Kinder verwalten,** Pakete 1–7c (#61–#78), siehe [Verlauf](verlauf/gruppen-kinder-verwalten.md).
- **Testtermine** bis 18.12. (#74).
- **Anmeldung und Datensparsamkeit:** [Entscheidung 0004](entscheidungen/0004-anmeldung-und-externe-dienste.md).

**Vom Projektinitiator zu bestätigen:** aktuell nichts.

**Für später gesammelt:**

- **Alles, was man hinzufügt, muss man auch wieder entfernen können** (Wunsch vom 25.10.). Es kann immer etwas versehentlich angekreuzt werden. Prüfen und vervollständigen:
  - Abzeichen auf der Ausweis-Karte bzw. im Pass entfernen. Die eigene GL kann das heute, eine eingeteilte GL kann ihre eigenen Vergaben bei der Aktion nicht zurücknehmen.
  - Anwesenheit abwählen, auch nach „Alle da“ und bei Aktionen.
  - Weitere Stellen, an denen nur Hinzufügen geht.
  - Entfernen immer protokollieren. Rückgängig ist besser als Rückfrage, wo es nur einen selbst betrifft.
- **Spielesammlung ausbauen und Bereich für Gruppenstunden** (Wunsch vom 2.11., genauer definieren wir es später gemeinsam):
  - **Mehr Spiele.** Dazu Ideen online recherchieren und in eigenen Worten neu beschreiben, nichts 1:1 übernehmen. Fremde Dokumente nur verlinken (Konzept: voll.bunt und KJS-Behelfe werden ohne Vereinbarung nicht übernommen).
  - **Quellen:**
    - https://www.jungschar.at/ferienlager/spielesammlung
    - https://www.jungschar.it/wordpress-2016/wp-content/uploads/2020/05/P%C3%A4dagogische-und-inhaltliche-Grundlagen.pdf
    - https://vollbunt.jungschar.at/suche/t-praxisbaustein
    - https://spiele.wien.jungschar.at/
    - https://www.dioezese-linz.at/institution/8059/jungschar/material/weiteresmaterial/article/22717.html
    - Dokumentvorlagen: https://www.dioezese-linz.at/institution/8059/jungschar/material/dokumentvorlagen
    - lokal `E:\Matthias Watzinger\Jungschar-Minileiterschulung August 2026`
  - **Anleitungen gut strukturiert und verständlich,** damit sich alle auskennen, mit einem festen Aufbau für jedes Spiel: Worum geht's, Vorbereitung, Ablauf in Schritten, Regeln/Sonderfälle, Varianten, Material, Alter/Gruppe/Dauer. Heute gibt es nur `ablauf` als Absatz plus optionale `regeln` (seit UNO mit Rummikarten).
  - **Detailseite je Spiel** (`/spiele/[id]`): Dort ist Platz für die volle Anleitung mit Schritten, Regeln, Varianten, Material, Anhängen und ggf. Illustration (Bildwelt aus dem Rework). Die Übersicht bleibt kompakt mit Karte bzw. Zeile und Link zur Detailseite statt Aufklappen.
  - **Anhänge:** Anleitungen zusätzlich als PDF oder andere Datei anhängen, auch offizielle Anleitungen. Das braucht das Backend (R2), Upload-Grenzen, Dateitypen und eine Sicherheitsprüfung (offen wie bei den Termin-Anhängen, Rework-Brief §18). Fremde Dokumente möglichst als Link anhängen, Dateien nur mit Erlaubnis bzw. eigene.
  - **Später eigener Bereich** für Gruppenstunden und Aktionen wie Basteln usw.
- **Mehrere Jungscharen aus verschiedenen Orten.** Heute gibt es nur Gruppen einer Jungschar, dann müssen Sicht und Teamarbeit je Jungschar getrennt werden.
- **Design-Runde** (Wünsche vom 19.10.):
  - Mehr mit Dialogen arbeiten. Icon-Knöpfe und ein „ⓘ“ mit Erklärung statt großer Knöpfe.
  - Jede Bezeichnung ohne Vorwissen verständlich, z. B. nicht nur „Erlaubnisse: Kleingruppe“.
  - Kompakter und übersichtlicher, jugendfreundlich und freundlich für Eltern, die mit Technik wenig zu tun haben.
  - Dazu: die Farbe der Füchse im Kalender, der doppelte Hinweis „Leitungsraum“ über dem Rücklink. (Die Foto-Karte ist mit D2 ins Stammblatt gewandert.)
  - **„wird protokolliert“ soll nirgends in der Oberfläche stehen** (Entscheidung 17.10.). Protokolliert wird trotzdem, das steht einmal in der Datenschutzinformation. Vorschläge, einen solchen Hinweis einzublenden, entfallen.
- **Offene Kleinigkeiten aus Reviews:**
  - Aus 5a: Zeichenzähler ohne `aria-live`, „Aus {Gruppe} nehmen“ und „Zurückziehen“ ohne Rückfrage, doppelte Hilfetexte zwischen `GruppeAufloesen` und `AnfragenBearbeiten`, `verwaltungAktionen.svelte.ts` (über 650 Zeilen) bei weiterem Wachstum aufteilen, am Handy ist der Reiter „Papierkorb“ im Umschalter der Verwaltung angeschnitten.
  - Aus 6: „Gruppe bearbeitet“ zeigt im Schnappschuss den neuen Namen, Löschfälle den alten. Gesperrte Kinder haben kein ⋯-Menü und damit kein „Protokoll ansehen“, der Weg geht über den Kind-Filter. Die Uhrzeiten der Startdaten hängen von der Zeitzone ab.
  - Aus 7: Stuft ein Admin eine Antragstellerin herab, steht im Protokoll „… hat den Antrag zurückgezogen“, ein eigener Satz wäre klarer. „zur Verantwortlichen“ im Protokoll nicht gegendert.
- **Fürs Backend #38 vorgemerkt:**
  - PDF des Kind-Protokolls: `kind-protokoll-geschickt` wird heute vor dem Erzeugen der Datei protokolliert. Im Backend erst erzeugen bzw. verschicken, dann protokollieren.
  - Admin-Übergabe: Vollzug als zeitgesteuerter Job, Mail-Versand echt. Widersprechen und Zurückziehen serverseitig gegen die Frist prüfen (ein offener Tab über den Vollzugstag geht heute noch).
  - Anmeldung nach [Entscheidung 0004](entscheidungen/0004-anmeldung-und-externe-dienste.md).
  - Ein Benutzerkonto hat Rollen (Leitungsperson, Eltern-Konto). Die wirkende Rolle ergibt sich je Anfrage aus dem Bereich, genau wie heute `bereichBetreten`. Meldet eine GL mit Eltern-Konto ihr Kind auf einer gemeinsamen Seite zu einer Aktion an, läuft das als Eltern-Konto.
  - `demo.gelesen` (gelesene Infos) gilt heute global, im Backend je Konto.
- **Bekannt unzuverlässig:** `protokoll.e2e.ts` „Kind-Protokoll: freigeben…“ (der Klick auf Lena landet manchmal nicht im Stammblatt), auch auf `main`. CI fängt es mit Wiederholungen ab.

---

## 1. Kurzfassung

- **Was ist das?** Eine mobile Web-App (PWA) für die Jungschar und die Minis der **Pfarre Hofkirchen an der Trattnach**. Später vielleicht ein Vorzeigemodell für die KJS OÖ.
- **Phase:** Phase 1 (MVP) wird gebaut, **ausschließlich mit Fantasiedaten**. Vor der öffentlichen Nutzung mit echten Daten braucht es die Freigabe von Pfarre und diözesanem Datenschutzreferat (Phase 0 als „Tor vor dem Go-live“).
- **Live (Testversion):** https://watzingerm21052.github.io/jungschar-hub/ (Suchmaschinen sind gesperrt)
- **Repo:** https://github.com/WatzingerM21052/jungschar-hub (privat)
- **Design-Leinwand:** https://claude.ai/artifact/B6EEaQAHWNFJB7TRVwYP1N (Runde 1: 15 Richtungen, Runde 2: R1–R5 + Farbtafel)
- **Konzept:** [docs/konzept/konzept-v2.md](konzept/konzept-v2.md)

---

## 2. Was fertig ist (Frontend, nur Fantasiedaten)

Die App startet auf `/einloggen` (`/anmelden` leitet um). Dort wählt man, als wer man die Testversion ausprobiert: Elternteil (Familie Berger), Jugendliche*r (Sophie, 15), Mitglied ab 18 (Elias), Leiter*in Katrin (Füchse) bzw. Sarah (Wichtel), Jungschar-Verantwortliche*r Theresa bzw. Veronika, Admin Johanna. Der Kontowechsel bleibt als Abkürzung.

| Bereich                    | Pfad                                                                                                                                                                                                                       | Inhalt                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Einloggen                  | `/einloggen`                                                                                                                                                                                                               | Test-Login je Rolle, steht im `sessionStorage`. Ohne Login offen sind nur `/einloggen` (bzw. die Umleitung `/anmelden`) und `/hilfe`.                                                                                                                                                                                                                                                                                                                                               |
| Start                      | `/`                                                                                                                                                                                                                        | Begrüßung, Kinder-Leiste (Eltern), „Als Nächstes“, „Bitte erledigen“ (Mini-Dienst zusagen, neue Info lesen), „Freiwillig“ (offene Anmeldungen) bzw. Tauschbörse (Jugendliche), Link zum Kalender                                                                                                                                                                                                                                                                                    |
| Kalender                   | `/kalender`                                                                                                                                                                                                                | Liste nach Tagen oder Monatsansicht. Eltern filtern nach Kind, Jugendliche sehen nur Eigenes, die Leitung filtert nach Gruppe. Marken „Jonas · Minis“ mit Kreis-Initial. Hinweis zum Kalender-Abo                                                                                                                                                                                                                                                                                   |
| Aktionen                   | `/aktionen`, `/aktionen/[id]`                                                                                                                                                                                              | Status (offen / fast voll / Warteliste / beendet), Belegung, Detailseiten mit Ablauf und Mitbringliste. Statisch vorgerendert. Anmelde-Knöpfe je Konto (je Kind, „Mich“, Leitung → Anmeldeliste), zeigen nur einen Hinweis.                                                                                                                                                                                                                                                         |
| Minis                      | `/minis`                                                                                                                                                                                                                   | Meine Dienste (je Konto: Jonas bzw. Sophie) mit „Zusagen“ und „Tausch anfragen“, Dienstplan, Tauschbörse („Ich kann übernehmen“), alles sofort mit Rückgängig. Dienste sind antippbar (ⓘ), die Übersicht aller Dienste steht im ⓘ am Seitentitel                                                                                                                                                                                                                                    |
| Meine Kinder / Meine Daten | `/mehr/kinder`, `/mehr/kinder/[kind]`, `/mehr/kinder/anmelden`, `/mehr/kinder/info/[kind]`                                                                                                                                 | Stammblatt ausfüllen, Einwilligungen und Widerruf, Vorschläge der Leitung bestätigen, Kind über Gruppen-Code oder Einladung hinzufügen, Löschung beantragen, Kind-Protokoll (wenn freigegeben). Volljährige koppeln ihre Eltern selbst (Info-Seite für gekoppelte Eltern).                                                                                                                                                                                                          |
| Leitungsraum               | `/leitung`, `/leitung/gruppe`, `/leitung/gruppe/[kind]`, `/leitung/planen`, `/leitung/minis`, `/leitung/aktionen` (alte Pfade `/leitung/gruppen`, `/leitung/abzeichen`, `/leitung/termine`, `/leitung/info` leiten weiter) | „Bitte erledigen“, Bereichskarten, die nächsten 7 Tage, großer Hinweis bei einer laufenden Admin-Übergabe. **Gruppe:** Anwesenheit, Kinder, Abzeichen, „Aufnehmen“ (Einladung, Gruppen-Code, Anmeldungen, Wechsel). **Stammblatt** je Kind (Notfallkarte und Abholung protokolliert, Vorschläge, Hinweis, Papier-Erklärungen, ⋯-Menü). **Planen**, **Minis-Dienstplan**, **Aktionen** (Anmeldelisten, Küchenübersicht: zuerst nur Zahlen, Namen erst auf Nachfrage, protokolliert). |
| Verwaltung                 | `/leitung/verwaltung`, `/leitung/verwaltung/protokoll`                                                                                                                                                                     | Nur Verantwortliche und Admin. Teile Gruppen · Leitung · Anfragen · Papierkorb: Gruppen anlegen, auflösen, löschen; Personen, Rollen, Rechte einschränken, Einteilung auf Zeit, Ursprungs-Admin; Löschanfragen, Hinweise, Admin-Übergabe; Papierkorb 30 Tage. **Protokoll:** Zeitleiste mit Filtern, Kind-Protokoll freigeben und als PDF, Archiv-Fristen.                                                                                                                          |
| Hilfe & Schutz             | `/hilfe`                                                                                                                                                                                                                   | 147 und Notrufe **nur zum Lesen, ohne Anruf-Knopf und ohne tel:-Link** (Kinderschutz), Beratungsstellen laut KJS Linz, eigene Abschnitte für Kinder und Erwachsene                                                                                                                                                                                                                                                                                                                  |
| Spielesammlung             | `/spiele`                                                                                                                                                                                                                  | 7 eigene Spiele, Suche, Filter nach Alter, Ort und Dauer                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Fundbüro                   | `/fundbuero`                                                                                                                                                                                                               | Nur Gegenstände. „Das gehört uns!“ sofort mit Rückgängig. Fundstücke bleiben, bis die Leitung sie über „⋯“ als abgeholt austrägt (sofort, mit Rückgängig).                                                                                                                                                                                                                                                                                                                          |
| Galerie                    | `/galerie`                                                                                                                                                                                                                 | Bewusst ohne Fotos (Platzhalter). Die Leitung stellt die Sichtbarkeit direkt in der Albumkarte ein (3 Stufen seit D2: nur wer dabei war, alle Familien der Jungschar, öffentlich), sofort mit Rückgängig, nur „Öffentlich“ mit Rückfrage. Fotos bleiben dauerhaft.                                                                                                                                                                                                                  |
| Mehr                       | `/mehr`, `/mehr/infos`, `/mehr/pass`                                                                                                                                                                                       | Kontowechsel, für Eltern Infos (mit „Neu“, öffnen = gelesen) und Abenteuer-Pass je Kind, Werkzeuge, Hilfe, Einstellungen                                                                                                                                                                                                                                                                                                                                                            |
| Einstellungen              | `/einstellungen`                                                                                                                                                                                                           | Familie, Benachrichtigungen, Theme-Vorschau, Datenexport (deaktiviert). Die Foto-Zustimmungen F1–F7 stehen seit D2 im Stammblatt.                                                                                                                                                                                                                                                                                                                                                   |

**Querschnitt:**

- **Navigation:**
  - Handy: Kopfleiste oben (eingeloggte Person, Badge „Testdaten ⓘ“, Knopf „Hilfe & Schutz“), untere Leiste mit genau 5 Punkten: Eltern und Jugendliche Start · Kalender · Aktionen · Minis · Mehr, die Leitung **Leitungsraum** · Kalender · Aktionen · Minis · Mehr.
  - PC ab 960 px: Seitenleiste links, unten Kontowechsel, Hilfe & Schutz und Einstellungen.
  - **Rework 2.0** stellt auf 4 Punkte am Handy und eine Seitenleiste mit drei Zuständen um (Brief §5).
  - Logik in `lib/navigation.ts`. **Nie ein Menüpunkt pro Termin oder Aktion**, ein Test prüft das. **Keine zweite Navigationsleiste** innerhalb eines Bereichs.
- **Rückgängig statt Rückfrage** (UX-Spezifikation §4):
  - Was nur einen selbst oder die App-Daten betrifft, passiert sofort. `melden(text, { rueckgaengig })` zeigt dann „Rückgängig“ mit Zeitbalken, ca. 8 Sekunden, pausiert bei Hover oder Fokus.
  - Rückfragen (`Bestaetigung.svelte`) gibt es nur, wenn andere betroffen sind.
  - Jede Zustandsänderung in `zustand.svelte.ts` hat eine Umkehr. Sofort-Aktionen geben `Umkehr | null` zurück.
- **Knopf-Sprache:** `Knopf.svelte` (haupt/neben/leise/gefahr) und `MehrMenue.svelte` („⋯“ für seltene Aktionen). Höchstens eine Hauptaktion pro Seite bzw. Unter-Tab.
- **Rollen und Rechte:** Positivliste in `lib/verwaltung/rechte.ts` (`istVerwaltung`, `istAdmin`, `teamDarfKind`). Jede ändernde Aktion in `lib/demo/zustand.svelte.ts` und `lib/demo/*Aktionen.svelte.ts` prüft ihre Rolle selbst, die Oberfläche blendet nur zusätzlich aus. Durchgesehen am 6.11. Ohne eigene Prüfung sind nur Hilfsfunktionen (`codeErzeugen`, `letztenWiderrufMerken`), reine Protokolleinträge (`notfallkarteOeffnen`, `abholungAnsehen`, `kuecheNamenAnsehen`) und `infoGelesen`. Seit P0 gilt das auch für Minis (`minisAktionen.svelte.ts`: Einteilen und Tausch bestätigen nur die Leitung, Zusagen, Tausch und Übernehmen nur für die eigenen Minis), Fundbüro und Galerie.
- **Protokoll:** wer, was, wann, bei wem, nie der Inhalt. Heikle Aktionen stehen einzeln, Routine wird gebündelt. Namen und Gruppen werden als Schnappschuss gespeichert.
- **Gemeinsamer Demo-Zustand** in `lib/demo/zustand.svelte.ts`: bleibt beim Seitenwechsel erhalten, wird beim Neuladen zurückgesetzt. `demoZuruecksetzen()` für Tests.
- **Konten (Testversion):** `lib/demo/konten.ts` (Ansichten und Konten), `lib/demo/sitzung.svelte.ts` (Anmeldung). „Du siehst die App als“ steht am PC unten in der Seitenleiste und am Handy unter „Mehr“. Ein Wechsel führt zur Startseite des Kontos. Ein Direktaufruf von `/leitung/*` setzt die Rolle auf Leitung.
- **Verständlichkeit:** Marken an Terminen nennen Kind und Gruppe („Lena, Jonas · Gruppe Füchse“). Filter haben eine sichtbare Überschrift. Die Monatsansicht hat eine Farblegende. Feste Begriffe und Erklärtexte kommen aus `lib/wortschatz.ts`, Fachbegriffe haben ein ⓘ.
- **Namen:** `anzeigeNamen()` in `lib/namen.ts` (Vorname, bei Doppelten das Nachnamen-Initial, sonst Nummer). Den vollen Nachnamen sieht nur, wer das Stammblatt sehen darf.
- **Logo, Favicon und App-Icon** sind das Jungschar-Bildzeichen, ausgeschnitten aus dem Logo auf jungschar.at. ⚠️ Die Zustimmung der KJS ist offen (E8, #10).
- **Barrierefreiheit:** „Zum Inhalt springen“, `aria-current`, echte Radio-Gruppen, natives `<dialog>`, `prefers-reduced-motion`, Touch-Ziele mindestens 44 px.
- **Backend** (`apps/api`): bisher nur `GET /api/status` und CORS. Noch keine Datenbank angelegt.

---

## 3. Technik

| Teil     | Technik                                                                                                                                                                                                                                                                                                                                                                                                 | Ort                                         |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Frontend | SvelteKit 3 + Svelte 5 (Runes), TypeScript 6, `adapter-static`, Basispfad `/jungschar-hub`                                                                                                                                                                                                                                                                                                              | `apps/web`                                  |
| Backend  | Hono auf Cloudflare Workers (portabel gehalten)                                                                                                                                                                                                                                                                                                                                                         | `apps/api`                                  |
| Hosting  | GitHub Pages (Frontend), Cloudflare Workers / D1 / R2 mit **EU-Jurisdiktion** (Backend, noch nicht deployt)                                                                                                                                                                                                                                                                                             | Entscheidungen 0001, 0002                   |
| Design   | Theme „Wald“: Tokens in `apps/web/src/lib/design/tokens.css` (seit B1 verbindlich: Status `--erfolg*`/`--warnung*`/`--hinweis-*`, Gruppenfarben `--gruppe-*` über `lib/gruppenFarben.ts`, Kinderpalette, Radien `--radius-gross/-mittel/-klein/-pille`, Schriftstufen `--text-*`, Abstände `--abstand-1…6`, Knöpfe und Felder 44 px), Schriften DM Serif Display und DM Sans über `@fontsource` (lokal) | Entscheidung 0003                           |
| Tests    | Vitest mit den Projekten **server** (Node) und **client** (Browser-Komponententests), Playwright mit den Projekten **handy** (Pixel 7) und **pc** (1440×900)                                                                                                                                                                                                                                            | `*.spec.ts`, `*.svelte.spec.ts`, `*.e2e.ts` |
| CI       | `ci.yml` (Typen, Lint, Unit, Client, E2E, API), `datenschutz-guard.yml` (gitleaks, keine Datendateien)                                                                                                                                                                                                                                                                                                  | `.github/workflows`                         |
| Deploy   | `deploy-pages.yml`: auf `main` erst nach grüner CI                                                                                                                                                                                                                                                                                                                                                      |                                             |

### Wichtige Dateien

```
apps/web/src/
  lib/design/tokens.css          Farben, Schriften, Radien, Abstände (nur Tokens verwenden, siehe B1)
  lib/wortschatz.ts              feste Bezeichnungen und ⓘ-Texte (eine Quelle, pruefen-Markierung)
  lib/components/Erklaerung.svelte  ⓘ-Erklärung im Dialog
  lib/gruppenFarben.ts           Gruppe → Farb-Token (Terminzeile, Kalender, Legende; unbekannt → --gruppe-sonst)
  lib/navigation.ts              feste Navigation
  lib/aufgaben.ts                „Bitte erledigen“ und „Als Nächstes“
  lib/verwaltung/                reine Regeln ohne Zustand: modell.ts (Typen), rechte.ts, einwilligung.ts,
                                 stammblatt.ts, loeschen.ts, papier.ts, hinweise.ts, infoEltern.ts,
                                 protokoll.ts (+ protokollPdf.ts), uebergabe.ts, gruppen.ts
  lib/demo/zustand.svelte.ts     gemeinsamer Demo-Zustand mit Umkehrfunktionen
  lib/demo/*Aktionen.svelte.ts   Aktionen mit Rollenprüfung und Protokoll (verwaltung, papier, rechte,
                                 einteilung, hinweis, infoEltern, protokoll, uebergabe)
  lib/demo/*.ts                  Fantasiedaten: termine, aktionen, minis, spiele, fundbuero, galerie,
                                 verwaltung (Personen, Kinder), konten, protokollStart
  lib/meldung.svelte.ts          Rückmeldungen (Toast) mit Rückgängig
  lib/namen.ts                   anzeigeNamen()
  lib/e2e-hilfen.ts              gemeinsame Schritte für Playwright
  lib/components/                Bausteine (Knopf, MehrMenue, Bestaetigung, Feld, Umschalter, …) und
                                 Ordner je Bereich: leitung, gruppe, stammblatt, meinkind, verwaltung, protokoll
  routes/                        Seiten (siehe Tabelle in §2)
apps/api/src/index.ts            Hono-Worker
```

### Befehle

```sh
npm install
npx vite dev --host 127.0.0.1 --port 5173   # in apps/web (siehe §4)
npm run check                            # Typen Web + API
npm test                                 # Unit-Tests Web + API
npm run lint -w @jungschar-hub/web       # Prettier + ESLint
npm run test:e2e -w @jungschar-hub/web   # Playwright Handy + PC (baut selbst)
```

In `apps/web`: `npx vitest run --project server` (Logik), `npx vitest run --project client <datei>` (Komponenten im Browser), `npx playwright test <datei>` (einzelne E2E-Datei).

**Teststand (2.11.2026):** 1080 Unit-Tests (server), 204 Komponententests (client), 2 API-Tests, E2E für Handy und PC, alle grün (CI).

---

## 4. Arbeitsweise und Stolperfallen

**Arbeitsweise:**

- **Immer auf einem eigenen Branch arbeiten** (`feat/…`, `fix/…`, `docs/…`). `main` ist geschützt und nimmt nur PRs mit grünen Checks an. Vor jedem Commit `git branch --show-current` prüfen.
- **Nur explizite Pfade stagen**, nie ganze Ordner (`git add -- <dateien>`).
- **PR → Checks abwarten → Squash-Merge.** Branches werden danach automatisch gelöscht.
- **Größere Aufgaben:** zuerst Spezifikation (`docs/superpowers/specs/`), dann je Paket ein Plan (`docs/superpowers/plans/`) mit einer Tabelle „Zustandsketten“ für das Review. Nach dem Merge den Verlauf in `docs/verlauf/` und §0 hier nachziehen.

**Werkzeuge und Fallen:**

- **Git unter Windows:** Netzbefehle mit `git -c http.sslBackend=schannel push|pull|fetch`. `gh pr merge` meldet danach beim lokalen Nachziehen einen SSL-Fehler, der Merge selbst klappt; danach mit schannel pullen.
- **Basispfad in Git Bash:** Ein lokaler Build mit Basispfad braucht `MSYS_NO_PATHCONV=1 BASE_PATH=/jungschar-hub …`, sonst wird der Pfad umgewandelt.
- **Playwright lokal:** Er läuft mit `workers: 1`. Mehrere parallele Chromium-Instanzen ließen Seitenaufrufe hängen, wenn wenig Arbeitsspeicher frei war. Lokal nur die betroffenen Dateien laufen lassen, den vollen Lauf macht CI (parallel, mit 2 Wiederholungen).
- **Port 4173:** Playwright startet die Vorschau selbst und bricht ab, wenn der Port schon belegt ist. Für eigene Sichtprüfungen deshalb einen anderen Port nehmen oder die Vorschau danach beenden (nur den Prozess mit „vite“ **und** „preview“, sonst trifft man den Playwright-MCP-Server).
- **Vorschau-Server nach jedem Build neu starten:** `vite preview` kennt sonst die neuen Dateinamen nicht und liefert 404.
- **Brave-Screenshots** (claude-in-chrome) hängen, wenn das Fenster im Hintergrund ist oder direkt nach einem Resize. Dann den Inhalt per `javascript_tool` prüfen. Die Handy-Breite (390 px) wird mit Playwright geprüft.
- **Dev-Server:**
  - `npm run dev:web -- --port …` reicht das Argument falsch weiter. Besser in `apps/web` `npx vite dev --host 127.0.0.1 --port 5173 --strictPort`.
  - Nach vielen Hot-Reloads lädt Vite Module doppelt (`?t=…`), die Anzeige wirkt dann inkonsistent, oder der Server hängt. Neu starten.
  - Unter Windows beendet das Stoppen der Shell den Vite-Prozess nicht. Den Node-Prozess gezielt beenden.
  - Für Sichtprüfungen ist `vite preview` am Build stabiler.
- **Svelte-Fallen:**
  - `obj[key] ??= []` auf `$state` gibt das rohe Array zurück, nicht den Proxy (`assignment_value_stale`). Deshalb erst zuweisen, dann lesen. Server-Unit-Tests (Node, ohne Proxys) fangen das **nicht**, nur Client- und E2E-Tests.
  - Nach einer Aktion, die den angezeigten Datensatz entfernt oder abschließt, nicht mehr aus abgeleiteten Werten (`$derived`) lesen: Werte vorher in eine Konstante holen (Paket 7: Absturz nach „Widersprechen“).
  - Funktionen, die Zustand lesen und schreiben, nie direkt in `$effect` aufrufen, sondern in `untrack(...)` bzw. `onMount`.
- **Testdaten folgen dem echten Datum:** `demoStichtag()` reicht das echte Datum bis 12.12.2026 durch, danach gilt der 13.10. Startdaten und Tests müssen für **jeden** Stichtag vom 13.10. bis 12.12. stimmen. Beim Ergänzen immer gegen das Ende des Fensters prüfen, nicht nur gegen heute. Tests legen ihre Termine möglichst selbst an und hängen nicht an „vergangen“ oder „kommend“ einzelner Termine (am 16./17.10. und ab 26.10. kippten deshalb schon Tests).
- **E2E:** Konten über `lib/e2e-hilfen.ts` wechseln (`alsAnsicht`, `kontoWechseln`, `alsLeitung`, `ueberMehr`), nicht mit `goto` neu laden: Neuladen setzt den Demo-Zustand zurück. `test`/`expect` kommen aus `lib/e2e-hilfen.ts` (jede Seite startet als Elternteil).
- **E2E:** Vor einem Klick nicht `count()` auf noch nicht gerenderte Listen verwenden, sondern auf `toHaveCount(n)` bzw. `toBeVisible()` warten.
- **Python unter Windows** schreibt Dateien mit CRLF. Mit `newline='\n'` öffnen oder danach Prettier laufen lassen.

**Abhängigkeiten:**

- **TypeScript 7** und **@types/node 26** sind zurückgestellt, Dependabot ignoriert diese Major-Updates. Grund: TS 7 bricht `eslint-plugin-svelte`, und die Laufzeit ist Node 24.

**Inhalte und Datenschutz:**

- **Svelte-Links** brauchen `resolve()` aus `$app/paths` (ESLint-Regel). Externe Links bekommen einen Kommentar `eslint-disable-next-line svelte/no-navigation-without-resolve`.
- **Keine echten Daten** im Repo, in Issues oder in Screenshots. Fremde Dokumente nur verlinken.
- **Externe Dienste und Inhalte** sind erlaubt, wo sie gebraucht werden oder am besten passen, aber mit so wenig Daten wie möglich (Entscheidung 0004).

---

## 5. Nächste Schritte nach §0

### Backend, erste echte API (#38), **nach dem Design Rework 2.0**

- D1-Datenbank **mit `--jurisdiction=eu`** anlegen. Das geht nur beim Anlegen, siehe Hinweis in `wrangler.toml`.
- Zuerst Tabellen ohne Personenbezug: Termine, Aktionen (ohne Anmeldungen) und Spiele. Die Fantasiedaten dienen als Seed.
- Lesen ohne Login. Schreiben erst mit Leitungs-Login nach [Entscheidung 0004](entscheidungen/0004-anmeldung-und-externe-dienste.md) (E-Mail + Passwort, 2FA für die Leitung, Passkey empfohlen).
- Frontend: Wechsel von `lib/demo` auf `fetch`, mit Lade- und Fehlerzuständen.
- Die Regeln in `lib/verwaltung/` und die Prüfungen in `lib/eingaben.ts` gelten im Backend genauso.

### Weitere Bausteine

- Impressum, Datenschutzinformation, Nutzungsbedingungen (#39). Pflicht vor dem Go-live.
- PWA: Grundgerüst steht (P9e2); offen sind Push und der Speicher für Server-Daten (#40, #38).
- Dunkles Theme und Theme-Auswahl (#41).
- Später, nach DSFA-Freigabe (Phase 2): Anmeldung mit Notfalldaten, Lager-Modus offline, Galerie mit echten Fotos.
- Mögliche Erweiterungen aus dem Leitungsbereich: Warteliste, Anmeldung durch Familien (Phase 2), PDF-Export der Anmeldelisten.

### Organisatorisch: Phase 0, vor dem Go-live (Issues #14–#20)

Gespräch mit der Pfarrleitung (#14), Datenschutzreferat der Diözese (#15), KJS Linz (#16), DSFA (#17), AVV (#18), Einwilligungstexte (#19), Leiter-Onboarding (#20). Der Datenschutzreferent bekommt erst ganz am Ende alles auf einmal: [datenschutz-pruefliste.md](datenschutz-pruefliste.md).

### Offene Entscheidungen

| #   | Frage                                      | Issue |
| --- | ------------------------------------------ | ----- |
| E2  | Pfarrleitung als Verantwortlicher          | #4    |
| E3  | Nutzt die Pfarre die Mini-App der KJSÖ?    | #5    |
| E4  | Rechtsgrundlage Gruppenzugehörigkeit       | #6    |
| E6  | Pfarr-Admin und Datenschutzzuständige*r    | #8    |
| E7  | Speicherfristen                            | #9    |
| E8  | Projektname und **Jungschar-Logo**         | #10   |
| E9  | Interesse der KJS OÖ (DiLK)                | #11   |
| E10 | Haftpflicht für den ehrenamtlichen Betrieb | #12   |
| E11 | Foto-Einwilligung 14–17                    | #13   |

E1 (Hofkirchen an der Trattnach) und E5 (Hosting) sind entschieden.

---

## 6. Wünsche und Vorgaben des Projektinitiators

- **Design:** Theme „Wald“ als Standard, Abenteuer-Pass aus R5, andere Richtungen später als Themes. Modern, klar und intuitiv für Kinder, Jugendliche und Erwachsene. Am PC und am Handy gleich gut, mit eigenem Layout je Gerät.
- **Farben:** zuerst Jungschar-Petrol, dann Pfarre und Diözese (Ocker, Gelb), die Gemeindewappenfarben nur für kleine Details.
- **Navigation:** übersichtlich, feste Bereiche, kein Menüpunkt pro Event. Keine überfüllten Leisten: Die Leitung bekommt einen Punkt „Leitungsraum“, darin keine zweite Leiste, sondern eine eigene, lebendige Seite (16. Oktober 2026).
- **Funktion zuerst, Design später gemeinsam:** Gestaltung und Struktur aller Seiten werden in einer eigenen Runde angesehen, wenn das meiste an Funktionalität steht (16. Oktober 2026). Das ist die Design-Runde ab 31.10. und das **Design Rework 2.0** ab 2.11. ([Brief](design-rework-2.0/designbrief.md)).
- **Funktionen selbst bauen**, aber immer mit Link zum offiziellen Jungschar-Angebot.
- **Notrufe:** Die App wählt nie selbst, auch nicht nach Rückfrage. Die Nummern stehen nur als Text da, damit Kinder nicht aus Versehen anrufen (14. Oktober 2026).
- **Rückfragen nur, wenn andere betroffen sind**, sonst sofort mit „Rückgängig“ (Spezifikation vom 14. Oktober 2026).
- **Alles, was man hinzufügt, muss man auch wieder entfernen können** (25. Oktober 2026).
- Die **Wahl- und Geschäftsordnung** der KJS Linz dient nur als Verweis und als Wissensquelle für die KI, das Konzept baut kein DiLK-Werkzeug.
- **Diözese erst vor der öffentlichen Nutzung kontaktieren.** Bis dahin wird mit Fantasiedaten gebaut.
- **Datenschutzreferent erst ganz am Ende, dann alles auf einmal.** Bis dahin nicht pro Änderung nachfragen. Offene Fragen kommen in [datenschutz-pruefliste.md](datenschutz-pruefliste.md).
- **Immer höchste Sicherheitsstandards, Best Practices und moderne Technik.** Im Zweifel die sicherere Variante wählen.
- **Anmeldung (30. Oktober 2026):** E-Mail + Passwort ist Pflicht, Passkey zusätzlich empfohlen, die Leitung zusätzlich mit 2FA. Google/GitHub erst nach der Anmeldung verknüpfbar, als schnellerer Weg. Details: [Entscheidung 0004](entscheidungen/0004-anmeldung-und-externe-dienste.md).
- **Externe Dienste (30. Oktober 2026):** Fremdinhalte, Schriften, Assets, Standort usw. sind erlaubt, wo sie gebraucht werden oder am besten passen. Daten an Externe aber immer so gering wie möglich halten, nichts Unnötiges weitergeben.
- **Alles verständlich und intuitiv:** Es muss klar erkennbar sein, was z. B. ein Gruppenname ist.
- **Fundbüro und Galerie speichern dauerhaft.** Fundstücke bleiben bis zum Austragen. In der Galerie wählt die Leitung pro Album die Sichtbarkeit (seit D2 drei Stufen, siehe unten).
- **Fotos (1. November 2026, #44 entschieden):** F1–F7 an einer Stelle im Stammblatt, Galerie mit drei Stufen (F2, F7, F4), bei 14–17 je Punkt beide Zustimmungen. Details in der Spezifikation D2.
- **Bedienung einfacher (14. Oktober 2026):** weniger Infos auf einmal, Infos dort, wo man sie braucht, klar strukturierte Navigation, Leisten bündig am Rand.
- **Kontenmodell klar zeigen:** Eltern mit mehreren Kindern, Kinder in mehreren Gruppen, Jugendlichen-Konten ab 14, Leitungskonten. Bei gleichen Vornamen in Listen den Nachnamen-Initial dazu.
