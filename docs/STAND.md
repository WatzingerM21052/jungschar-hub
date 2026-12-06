# Projektstand & Übergabe

**Stand:** 1. Dezember 2026 · `main` = live, **mit dem ganzen früheren PR-Stapel** (#156 am 1.12. als ein Squash-Commit, darin #139, #140 D5 und #142–#155; #141 einzeln). Struktur-Audit umgesetzt; **als Nächstes Paket 7** (Reihenfolge in §0).

Dieses Dokument ist der Einstieg für jede neue Arbeitssitzung: Was gibt es, wie läuft es, worauf muss man achten, was kommt als Nächstes. Was in früheren Paketen im Detail gebaut und entschieden wurde, steht im [Verlauf](verlauf/). Einen Überblick über alle Dokumente gibt [docs/README.md](README.md).

---

## 0. ⚠️ Hier weitermachen (Übergabe 30. November 2026)

**Stand der Branches (30.11. nachts):**

- **`main` = live** enthält seit 1.12. alles: Der frühere Stapel (#139 D4 → #142 P9f1 → … → #155 Feier/Leer → #156 Designplan) ging als **ein Squash-Commit über #156** nach `main`, D5 (#140) wurde vorher in #156 hineingemergt (Konflikte in Umschalter, Anwesenheit, Prüfliste zusammengeführt). #141 (Doku Designbild) ist einzeln gemergt. Die übrigen PRs des Stapels sind als „in #156 enthalten“ geschlossen.
- **Merge-Regeln des Repos:** nur Squash, Pflicht-Checks Secrets-Scan, Keine Datendateien, Web, API; kein Bypass. Die CI läuft seit 1.12. wieder (Abrechnung). Neue Arbeit also wieder als einzelner Branch → PR → grüne CI → Squash.
- **Tests (30.11.):**
  - Vitest (1.12.): 3287 grün. Die zwei W2-Tests in `minisAbschied.spec.ts` sind datumsfest gemacht (sie fanden eine ältere Vertretung aus den Startdaten).
  - Playwright: Der volle Lauf vom 30.11. war grün bis auf Stellen, die seither angepasst und gezielt nachgeprüft sind (Kalender, Leitung, Verwaltung, Archiv, Sakristei, Minis).
  - `Bestaetigung.svelte.spec.ts` („verschieben …“) fällt unter Last gelegentlich, einzeln läuft er grün.

**Designplan vom 29.11. und Wunschliste vom 30.11. (alles in #156):**

- **Designplan:** [Artifact](https://claude.ai/artifact/JeCyUKC7YHxp6ymutsj1xY), Pakete 1–5. Dazu gehören die Minis-Szene nach der Pfarrkirche, die Archiv-Seite `/archiv`, die Tageszeit überall (`data-tageszeit`), Galerie-Stapel, die Detailseite für Spiele, die Fundbüro-Anhänger und Bildkacheln bei den Aktivitäten.
- **Entwürfe für Gruppe und Planen (30.11.):** [Artifact](https://claude.ai/artifact/DobMirPi2R7ziw77DCJHcY), je drei Varianten. Gewählt: **Gruppe A** mit Zeitstreifen und **Planen B**, wobei „Planen“ ganz im Kalender aufgeht.
- **Wunschliste 30.11., erledigt:**
  1. **Pass:** ganze Breite, Neuestes oben, Suche, kein Zähler und keine Rangliste.
  2. **Abzeichen-Katalog:** Die Leitung legt Abzeichen an, bearbeitet und löscht sie.
  3. **Fundbüro v3:** Holzwand mit Detailansicht.
  4. **Galerie und Spielesammlung:** Galerie-⋯-Menü je Album, Spiele-Verwaltung für die Leitung, 112 Spiele (Feld `quelle`, eigene Worte), freie Alter/Dauer-Felder und Sortier-Menü.
  5. **Legenden hinter ⓘ überall** (Commit 1662379): Erklärsätze und Legenden stehen in `Erklaerung`-Dialogen, Status-Sätze bleiben. Bei jeder neuen Seite gleich so machen.
  6. **Minis-Karten kompakt** (b10329f): Name, Team, Gewand; der Rest im Detail-Dialog. „Vor dem Dienst“ als Dialog.
  7. **Kalender als zentraler Ort, Planen aufgelöst** (1565345):
     - „Neuer Termin“ im Kalender (`TerminAnlegen`) mit Vorlagen Gruppenstunde, Ausflug, Feier, Eigener Termin. Die Minis-Leitung legt zusätzlich **Gottesdienste** an, vorbelegt nach der Wochenordnung der Pfarre (Sa 19:00 Vorabend, So 9:30, sonst 19:00). Sie erscheinen im Minis-Plan.
     - Klick auf einen Termin öffnet `TerminDetail` mit Bearbeiten, Absagen, Löschen (Löschen nur bei selbst angelegten). Extra-Dienste und Proben führen mit „Im Minis-Plan bearbeiten“ direkt in ihren Dialog (`/leitung/minis?bearbeiten=<id>`).
     - Leitungsraum: Karte „Termine“ mit „Termin anlegen“ (`/kalender?neu`) und „Info an die Gruppe“ als Dialog (`/leitung?info`). Der Menüpunkt „Planen“ ist weg, alte Pfade leiten weiter.
  8. **Sakristei und Gewandgröße verknüpft** (6c5aa86): Gewand geben setzt die Gewandgröße des Minis, Größe eines vergebenen Gewands ändern zieht beim Träger mit.
  9. **Gruppe: Überblick mit Zeitstreifen** (ca008c8): neuer Standardteil „Überblick“ mit Zeitstreifen (14 Tage), nächster Gruppenstunde, „Unsere Kinder“ mit Anwesenheitspunkten, „Gerade wichtig“ nur bei Anlass, Abzeichen des Arbeitsjahres. Regeln in `lib/gruppe/ueberblick.ts`.
  10. **Verwaltung: Personen anklickbar** (Paket 1, 30.11.): Ein Klick auf eine Zeile im Teil „Leitung“ öffnet einen Detail-Dialog mit Rolle (ⓘ), Gruppen (Link zur Gruppe), Minis, Einteilungen, Rechten (eingeschränkte werden genannt) und einem verknüpften Konto. „Ändern“ zeigt dieselben Einträge wie ⋯ als Liste im Dialog, „Im Protokoll ansehen“ öffnet das Protokoll mit Filter auf die Person. **Kontaktdaten** (Mail, Telefon) hat eine Leitungsperson im Modell noch nicht, die kommen mit dem Backend.
- **Als Nächstes, in dieser Reihenfolge (vom Projektinitiator so gewünscht):**
  1. ~~Verwaltung: Personen anklickbar~~ erledigt (siehe Punkt 10 oben).
  2. ~~Minis-Verlauf zusammenlegen~~ erledigt 30.11.: beide Routen nutzen den Baustein `minis/MiniVerlaufSeite.svelte` (Route gibt nur Recht und Zurück-Link vor). Einen Fehler gab es nicht: Beide Seiten laufen, in Brave flüssig (vom Projektinitiator bestätigt). „Reparieren“ war eine ungenaue Notiz.
  3. ~~Neuigkeiten und Infos zusammenlegen~~ erledigt 30.11.: Baustein `NeuigkeitenListe.svelte` mit Filtern „Alle · Infos der Leitung · Aktionen · Alben“. Er ist in `/neuigkeiten` eingebunden (Filter in der Adresse, `?filter=infos`) und in `/mehr/infos` (Filter „Infos“ vorgewählt). Dort gibt es **keine Umleitung**, damit Familienbereich, Doppelrolle (Katrin liest als Elternteil), Navigation und alte `#<id>`-Links bleiben. Infos klappen in der Liste auf und gelten dann als gelesen. Der Filter „Infos“ zeigt alles, was noch nicht im Archiv liegt (90 Tage), „Alle“ zeigt die letzten 30 Tage. Jugendliche sehen keinen Filter „Infos“ (seit Paket 4 hat ihn die Leitung). Nebenbei sind zwei seit dem Kalender-Umbau veraltete Glocken-E2E-Tests (`/leitung/info`, `/leitung/termine`) nachgezogen.
  4. ~~Archiv „Infos“ auch für die Leitung~~ erledigt 30.11.: Das Archiv bleibt die zentrale Seite. Die Leitung hatte dort schon „Infos“, aber keinen Weg zu den Neuigkeiten. Neu ist das **Anschlagbrett** im Leitungsraum (`components/leitung/Anschlagbrett.svelte`, rechte Spalte unter der Woche): Kork im Holzrahmen, die drei neuesten Neuigkeiten als Dinge daran (Info = Notizzettel mit Reißnagel in der Gruppenfarbe, Aktion = Plakat mit Klebestreifen, Album = Sofortbild), „Alles am Brett“ → `/neuigkeiten`. Am Handy alle drei in einer Reihe. Hover ändert nur den Schatten. In `/neuigkeiten` hat die Leitung jetzt den Filter „Infos der Leitung“ (Infos an ihre sichtbaren Gruppen, ohne „Neu“-Marke und ohne Gelesen-Zählung) samt Archiv-Link. Vergangene Gottesdienste (Gruppe `minis`) stehen für die Leitung im Archiv unter „Termine“, wie im Kalender.
  5. ~~Kind-Daten vereinheitlichen~~ erledigt 30.11.: Familie (`FamilienStammblatt`) und Leitung (`/leitung/gruppe/[kind]`) haben denselben Aufbau. Eine Spalte (die Familie hatte zwei), dieselbe Reihenfolge Stammdaten → Erlaubnisse → Abholung → Notfallkarte → Hinweis (→ Anmerkung der Eltern) → Abenteuer-Pass → zuletzt Einwilligungen (Familie: „Einwilligungen und Rechte“, Leitung: „Zustimmungen“ auf Papier, von der Mitte ans Ende verschoben). Neue gemeinsame Bausteine: `stammblatt/AufEinenBlick.svelte` (Marken: Allergie → #notfall ohne Aufklappen, Widerruf, Fotos, Allein heim; nur Leitung: ohne Eltern-Konto, Wechsel, offene Vorschläge), `stammblatt/Sprungmarken.svelte` (Familie ab 1100 px, Leitung ab 1240 px wegen Kinderliste) und `kindUntertitel()` in `verwaltung/stammblatt.ts` („8 Jahre · Geburtstag 15. März · Füchse“). Bewusst verschieden bleibt nur die Notfallkarte: bei der Leitung zugeklappt, weil das Aufklappen protokolliert wird.
  6. ~~Struktur-Audit~~ erledigt 1.12. (`docs/struktur-audit-2026-11-30.md`, vom Projektinitiator freigegeben: Nr. 1–8 und 11, Nr. 9/10 bleiben so, Nr. 12 vor dem Echtbetrieb):
     - Die Leitungsseite `/leitung/aktionen` heißt überall **„Anmeldungen & Küche“** (`wortschatz.anmeldungenKueche`: Menü, Leitungsraum-Karte, Seitentitel). „Aktionen“ ist nur noch der Katalog `/aktionen`.
     - Der Menüpunkt `/mehr/infos` heißt **„Neuigkeiten“** (Hinweis „Infos der Leitung, neue Aktionen und Alben“), der Filter „Infos“ bleibt vorgewählt.
     - Einstellungen ohne „Fotos“ und ohne „Abenteuer-Pass“. Die Pass-Ansicht (Wanderkarte / Pass-Heft) wählt man jetzt auf `/mehr/pass` selbst (Umschalter „Ansicht des Passes“, gilt je Gerät).
     - Die fünf Umleitungsseiten `/leitung/abzeichen`, `/gruppen`, `/info`, `/planen`, `/termine` sind gelöscht.
     - **Archiv** ist vierter Punkt unter **Entdecken** (Menü, PC-Seitenleiste, `/entdecken`).
     - Profil ohne „Deine Bereiche“. Profil, Einstellungen und Konto & Sicherheit haben unter dem Kopf je zwei Querverweise auf die anderen beiden Seiten (`ProfilSeitenWege.svelte`).
     - `/muster` gibt es nur im Testbetrieb: Ein Build mit `VITE_ECHTBETRIEB=ja` (`lib/betrieb.ts`) liefert dort 404 und nimmt die Seite aus den freien Seiten. Die Pages-Testversion bleibt Testbetrieb.
  7. ~~**Professionelleres Design**~~ erledigt 5.12.: für Aktionen (Karten edler), Gruppenraum der Kinder, Minis-Plan, Anmeldung; ~~vergangene Tage in der Kalender-Liste ausgrauen~~ (Monat seit 30.11.; Liste: heute schon vorbei → ausgegraut mit „Vorbei“, 5.12.); ~~Verwaltung: Einträge der Gruppenverwaltung springen zur Gruppe~~ (seit 30.11., Test in `verwaltung.svelte.spec.ts`). Aktionen-Karten: Variante B „Eintrittskarte“ umgesetzt (5.12.) mit Suche, Filter, Sortierung, Blättern (30/Seite) und Archiv-Hinweis; A/C später als Alternativen im geplanten Einstellungs-Dialog „Designs selbst gestalten“ (Entwurf-Artifact NPJHhazajvQydEkk3hiDjy). Minis-Plan: Variante B „Zeitleiste mit Plätzen“ für die Leitung umgesetzt (5.12., `darstellung="zeitleiste"`); Familien sehen weiter die Wochenzeile (A), C „Messbuch“ später (Entwurf NGg1SZgUUqWHuLPANVHuPg). Kopf A „Kopfband“ umgesetzt (5.12., `kopf="band"`): Band mit Titel, eine Werkzeugleiste, Planwahl als eigene Liste (Archiv getrennt, Suche ab 8, max. 60) und „Noch zu besetzen“ (3 sichtbar, „Alle n zeigen“); Kopf B/C später in „Designs selbst gestalten“. Anmeldungen & Küche: Variante A „Leitstand“ umgesetzt (5.12.): links alle Aktionen (Kommend/Archiv getrennt, Suche, 30/Seite), rechts Bild-Band mit Status und Reitern Anmeldeliste (Suche immer, Filter Platz/Gruppe, 20/Seite) und Küche (Zahlenkacheln, Namen nur im Dialog mit Suche/Allergen-Filter, protokolliert); `Blaettern` hat jetzt „Seite eingeben“; B „Aktionsbühne“/C „Tagesblatt“ später (Entwurf PdeJQporpQHPJ8SFdx6784). Gruppenraum war schon fertig (7a–7d #163–#166, Überblick #167, Jahreswechsel #168). Punkt 7 damit erledigt.
  8. ~~Landschaften nach Tageszeit~~ erledigt 5.12. (#170): Startseite/Einloggen (`lib/landschaft/huegelland.ts`, Himmel deckend bis oben, Begrüßung abends/nachts hell), Leitungs-Kulisse über die ganze Seite auf allen Leitungs-Seiten (`lib/landschaft/dorf.ts`, mit Wimpeln, Rauch, Drachen, Laternenumzug), Lagerplatz der Familienseiten (`lib/landschaft/lager.ts`, Lagerfeuer, Lichterkette, Glühwürmchen) und Jahreswechsel-Kopf nach Tageszeit. Farben je Tageszeit und Ebene in einer Datei, Kontrast-Tests in `dorf.spec.ts`/`lager.spec.ts`. Merken: kein Dunst über ~45 % und kein Ausblenden nach oben (wirkte wie weißer Schleier). Eine wirklich dunkle Nacht bräuchte helle Schrift, also ein Dunkel-Theme (Idee, nicht begonnen).
  9. **Familienseiten veredeln** (begonnen 6.12., Entwurf auf der Design-Leinwand „Familienseiten Entwurf“): „Meine Kinder“ zeigt je Kind einen Jungschar-Ausweis (`components/meinkind/KindAusweis.svelte`, Logik `lib/meinkind/ausweis.ts`): Gruppenszene, die ins Papier ausläuft (`AusweisSzene.svelte`, Wald mit Zelt oder Kirche bei Minis), Alter, „Dabei seit“ (gleiche Regel wie im Abenteuer-Pass, `dabeiSeitVon`), Pass-Reihe, die nächsten zwei Termine und drei Stempel (Stammblatt, Notfallkarte, Einwilligungen; grün mit Haken, rot gestrichelt „Notfallkarte ausfüllen“ mit Sprung zum Abschnitt). Feste Mengen: immer fünf Pass-Plätze, ab dem sechsten Abzeichen „+n“ auf dem letzten Platz; zwei Termine (am Handy einer); drei Stempel. Breit/schmal per Container-Abfrage (ab 820 px drei Spalten). Später wählbar unter „Designs selbst gestalten“: A Familienmappe, B Erst das Wichtige, C1 Original. Offen: Neuigkeiten, Startseite „Als Nächstes“.
- **Gottesdienste aus der Wochenordnung der Pfarre** (geklärt 30.11.): Die Pfarre veröffentlicht **jede Woche ein PDF** auf https://www.dioezese-linz.at/pfarre/4132/leben/gottesdienst (erreichbar über https://www.dioezese-linz.at/hofkirchen-trattnach → „Zur Wochenordnung“). Dort stehen die aktuelle Woche und die zwei Wochen davor, die neueste oben. Linktext: „Download Wochenordnung KW 49 2026 (30.11.2026-06.12.2026)“, manchmal mit Zusatz. Die Download-Adresse (`/dl/<Token>/49_Woche_2026_NEU_1_pdf`) ändert sich jede Woche und lässt sich nicht vorhersagen, darum den Link immer aus der Liste lesen. Einen iCal- oder RSS-Feed gibt es nicht.
  - **Aufbau des PDFs** (Seite 1 hat eine Textebene, Seite 2 enthält nur Plakate): Kopfzeile „49.Woche: 30. November – 06. Dezember 2026“. Danach ein Block je Tag mit Wochentag, Datum („01. Dez. 2026“) und Heiligen- oder Festtag. In jedem Block stehen Zeilen der Form `06.00 RORATE (Wtgdl. Marianne Huber)` bzw. `19.00 VORABENDGOTTESDIENST (Pfarrprov. Franz Wild)`, also Uhrzeit, Art in Großbuchstaben und Leitung in Klammern. Darunter folgen Messintentionen mit `→`. Manchmal stehen Nebentermine in einer rechten Spalte (z. B. „18.30 Treffen pfarrlicher Besuchsdienst“), und es gibt auch Termine ohne Gottesdienst (ROSENKRANZGEBET, EUCHARISTISCHE ANBETUNG). Ministrantinnen und Ministranten stehen **nicht** im PDF.
  - **Datenschutz:** Die Intentionen nennen Verstorbene und Familien mit Namen. Übernommen werden nur Datum, Uhrzeit, Art und Festtag, **keine Intentionen**. Das echte PDF kommt nicht als Testdatei ins Repo; für Tests wird eine Fassung mit erfundenen Namen gebaut.
  - **Umsetzung (eigenes Paket, mit Backend):** Ein Abruf im Backend liest wöchentlich die Liste, lädt das neueste PDF, zieht den Text heraus und legt die Gottesdienste als **Vorschläge** im Minis-Plan an. Die Minis-Leitung bestätigt sie und teilt dann ein. Rückfall: PDF selbst hochladen. Ein direkter Abruf aus dem Browser scheitert an CORS. Der Zerleger ist reines TypeScript und wird mit Tests abgesichert. Wenn sich das Layout ändert, meldet er „nicht erkannt“ statt still falsche Termine anzulegen. Bis dahin gilt die Vorbelegung nach Wochenordnung (Sa 19:00, So 9:30, Do 19:00, 1. Do 18:30 Anbetung).
- **Später (mit Backend): überall Vorlage oder eigenes Bild.** Wo es Bilder oder Icons gibt (Abzeichen, Spiele, Fundsachen, Aktionen, Alben, Gruppen …), wählt man entweder eine Vorlage oder lädt ein eigenes Bild hoch bzw. macht ein Foto. Wer keines hat, nimmt eine Vorlage. Geplant ist ein gemeinsamer Baustein „Bild wählen“. Dazu kommen später mehr Vorlagen (Wunsch vom 30.11.).

**Arbeitsweise für diesen Stand:**

- **Arbeitsbaum:** `code/main/.claude/worktrees/agent-adf4d946592d7674a` (Branch `feat/designplan-szene`). Die Vorschau läuft aus `code/p6` mit `npm run dev` auf Port 5173. Geänderte Dateien kopiert man dorthin. Achtung: `code/p6` hat einen lokalen PROBE-Patch in `gruppen.ts` und `bilder.ts`, diese Dateien nie zurück- und nie hinüberkopieren; Änderungen dort nur gezielt einsetzen (z. B. `startAnwesenheit`). Der PROBE-Patch legt Probe-Abzeichen mit gleichem Titel an, darum steht im Gruppen-Überblick der Vorschau „Rallye“ doppelt; im echten Stand nicht.
- **E2E lokal:** `pw-ohne-build.config.ts` (nur lokal, nie einchecken) prüft `npm run preview` aus dem Arbeitsbaum. Vorher dort `npm run build`, sonst testet man den alten Stand. `/kalender` schaltet nicht selbst in die Leitung um: In Tests `direktAls(page, 'leitung', …)` verwenden.
- **Vor jedem Push:**
  - Prettier, ESLint und `icons.spec` (keine Pfeil-, Haken- oder ⋯-Zeichen außerhalb von Kommentaren).
  - Nach CSS-Änderungen `npm run build`, denn der Dev-Server verschluckt kaputtes CSS.
  - Vitest mit `--maxWorkers=2`. Vitest und Playwright nie gleichzeitig laufen lassen.
- **Private Unterlagen nie einchecken:**
  - `Spielideen/`, `privat/` und `static/_dummy/` stehen in `.gitignore`.
  - Fremde Unterlagen werden nur in eigenen Worten übernommen.
  - Namen anderer Schulungsteilnehmer kommen nicht ins Repo.
- **Offizielle Angebote** stehen gesammelt in der Anleitung (Abschnitt „Offizielle Angebote“), nicht mehr auf jeder Seite (siehe §6).

**Frühere Übergaben** (Rework 2.0 P0–P13, D1–D5, P9a–P9f2b, Durchsichten, Feinschliff) stehen jetzt im [Verlauf](verlauf/rework-2.0-bis-p9f2b.md).

**Vom Projektinitiator zu bestätigen:** aktuell nichts.

**Für später gesammelt:**

- **Alles, was man hinzufügt, muss man auch wieder entfernen können** (Wunsch vom 25.10.). Es kann immer etwas versehentlich angekreuzt werden. Prüfen und vervollständigen:
  - Abzeichen auf der Ausweis-Karte bzw. im Pass entfernen. Die eigene GL kann das heute, eine eingeteilte GL kann ihre eigenen Vergaben bei der Aktion nicht zurücknehmen.
  - Anwesenheit abwählen, auch nach „Alle da“ und bei Aktionen.
  - Weitere Stellen, an denen nur Hinzufügen geht.
  - Entfernen immer protokollieren. Rückgängig ist besser als Rückfrage, wo es nur einen selbst betrifft.
- **Spielesammlung ausbauen und Bereich für Gruppenstunden** (Wunsch vom 2.11., genauer definieren wir es später gemeinsam):
  - **Mehr Spiele** (seit 29.11. sind es 112, weitere gern). Dazu Ideen online recherchieren und in eigenen Worten neu beschreiben, nichts 1:1 übernehmen. Fremde Dokumente nur verlinken (Konzept: voll.bunt und KJS-Behelfe werden ohne Vereinbarung nicht übernommen).
  - **Quellen:**
    - https://www.jungschar.at/ferienlager/spielesammlung
    - https://www.jungschar.it/wordpress-2016/wp-content/uploads/2020/05/P%C3%A4dagogische-und-inhaltliche-Grundlagen.pdf
    - https://vollbunt.jungschar.at/suche/t-praxisbaustein
    - https://spiele.wien.jungschar.at/
    - https://www.dioezese-linz.at/institution/8059/jungschar/material/weiteresmaterial/article/22717.html
    - Dokumentvorlagen: https://www.dioezese-linz.at/institution/8059/jungschar/material/dokumentvorlagen
    - lokal `E:\Matthias Watzinger\Jungschar-Minileiterschulung August 2026` und `code/main/Spielideen/` (beides privat, nie einchecken)
  - **Anleitungen gut strukturiert und verständlich,** damit sich alle auskennen, mit einem festen Aufbau für jedes Spiel: Worum geht's, Vorbereitung, Ablauf in Schritten, Regeln/Sonderfälle, Varianten, Material, Alter/Gruppe/Dauer. Heute: `ablauf` wird auf der Detailseite in Schritte zerlegt, dazu optional `regeln` und `quelle`. Varianten fehlen noch.
  - **Detailseite je Spiel** (`/spiele/[id]`, **seit #156 da**): Dort ist Platz für die volle Anleitung mit Schritten, Regeln, Varianten, Material, Anhängen und ggf. Illustration (Bildwelt aus dem Rework). Die Übersicht bleibt kompakt mit Karte bzw. Zeile und Link zur Detailseite statt Aufklappen.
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

| Bereich                    | Pfad                                                                                                                                                                                                                       | Inhalt                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Einloggen                  | `/einloggen`                                                                                                                                                                                                               | Test-Login je Rolle, steht im `sessionStorage`. Ohne Login offen sind nur `/einloggen` (bzw. die Umleitung `/anmelden`) und `/hilfe`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Start                      | `/`                                                                                                                                                                                                                        | Begrüßung, Kinder-Leiste (Eltern), „Als Nächstes“, „Bitte erledigen“ (Mini-Dienst zusagen, neue Info lesen), „Freiwillig“ (offene Anmeldungen) bzw. Tauschbörse (Jugendliche), Link zum Kalender                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Kalender                   | `/kalender`                                                                                                                                                                                                                | Liste nach Tagen oder Monatsansicht; Klick auf einen Termin zeigt die Details, die Leitung legt hier Termine an („Neuer Termin“ mit Vorlagen, Gottesdienste für die Minis-Leitung) und bearbeitet sie. Eltern filtern nach Kind, Jugendliche sehen nur Eigenes, die Leitung filtert nach Gruppe. Marken „Jonas · Minis“ mit Kreis-Initial. Hinweis zum Kalender-Abo                                                                                                                                                                                                                                                         |
| Aktionen                   | `/aktionen`, `/aktionen/[id]`                                                                                                                                                                                              | Status (offen / fast voll / Warteliste / beendet), Belegung, Detailseiten mit Ablauf und Mitbringliste. Statisch vorgerendert. Anmelde-Knöpfe je Konto (je Kind, „Mich“, Leitung → Anmeldeliste), zeigen nur einen Hinweis.                                                                                                                                                                                                                                                                                                                                                                                                 |
| Minis                      | `/minis`                                                                                                                                                                                                                   | Meine Dienste (je Konto: Jonas bzw. Sophie) mit „Zusagen“ und „Tausch anfragen“, Dienstplan, Tauschbörse („Ich kann übernehmen“), alles sofort mit Rückgängig. Dienste sind antippbar (ⓘ), die Übersicht aller Dienste steht im ⓘ am Seitentitel                                                                                                                                                                                                                                                                                                                                                                            |
| Meine Kinder / Meine Daten | `/mehr/kinder`, `/mehr/kinder/[kind]`, `/mehr/kinder/anmelden`, `/mehr/kinder/info/[kind]`                                                                                                                                 | Stammblatt ausfüllen, Einwilligungen und Widerruf, Vorschläge der Leitung bestätigen, Kind über Gruppen-Code oder Einladung hinzufügen, Löschung beantragen, Kind-Protokoll (wenn freigegeben). Volljährige koppeln ihre Eltern selbst (Info-Seite für gekoppelte Eltern).                                                                                                                                                                                                                                                                                                                                                  |
| Leitungsraum               | `/leitung`, `/leitung/gruppe`, `/leitung/gruppe/[kind]`, `/leitung/minis`, `/leitung/aktionen` (die alten Umleitungspfade sind seit 1.12. gelöscht) | „Bitte erledigen“, Bereichskarten, die nächsten 7 Tage, großer Hinweis bei einer laufenden Admin-Übergabe. **Gruppe:** Überblick (Zeitstreifen, nächste Stunde, Kinder mit Anwesenheitspunkten, Gerade wichtig), Anwesenheit, Kinder, Abzeichen, „Aufnehmen“ (Einladung, Gruppen-Code, Anmeldungen, Wechsel). **Stammblatt** je Kind (Notfallkarte und Abholung protokolliert, Vorschläge, Hinweis, Papier-Erklärungen, ⋯-Menü). **Termine** (im Kalender, Info an die Gruppe als Dialog), **Minis-Dienstplan**, **Anmeldungen & Küche** (Anmeldelisten, Küchenübersicht: zuerst nur Zahlen, Namen erst auf Nachfrage, protokolliert). |
| Verwaltung                 | `/leitung/verwaltung`, `/leitung/verwaltung/protokoll`                                                                                                                                                                     | Nur Verantwortliche und Admin. Teile Gruppen · Leitung · Anfragen · Papierkorb: Gruppen anlegen, auflösen, löschen; Personen, Rollen, Rechte einschränken, Einteilung auf Zeit, Ursprungs-Admin; Löschanfragen, Hinweise, Admin-Übergabe; Papierkorb 30 Tage. **Protokoll:** Zeitleiste mit Filtern, Kind-Protokoll freigeben und als PDF, Archiv-Fristen.                                                                                                                                                                                                                                                                  |
| Hilfe & Schutz             | `/hilfe`                                                                                                                                                                                                                   | 147 und Notrufe **nur zum Lesen, ohne Anruf-Knopf und ohne tel:-Link** (Kinderschutz), Beratungsstellen laut KJS Linz, eigene Abschnitte für Kinder und Erwachsene                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Spielesammlung             | `/spiele`, `/spiele/[id]`                                                                                                                                                                                                  | 7 eigene Spiele, Suche, Filter nach Alter, Ort und Dauer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Archiv                     | `/archiv`                                                                                                                                                                                                                  |
| Fundbüro                   | `/fundbuero`                                                                                                                                                                                                               | Nur Gegenstände. „Das gehört uns!“ sofort mit Rückgängig. Fundstücke bleiben, bis die Leitung sie über „⋯“ als abgeholt austrägt (sofort, mit Rückgängig).                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Galerie                    | `/galerie`, `/galerie/[id]`                                                                                                                                                                                                | Bewusst ohne Fotos (Platzhalter). Die Leitung stellt die Sichtbarkeit direkt in der Albumkarte ein (3 Stufen seit D2: nur wer dabei war, alle Familien der Jungschar, öffentlich), sofort mit Rückgängig, nur „Öffentlich“ mit Rückfrage. Fotos bleiben dauerhaft.                                                                                                                                                                                                                                                                                                                                                          |
| Mehr                       | `/mehr`, `/mehr/infos`, `/mehr/pass`                                                                                                                                                                                       | Kontowechsel, für Eltern Infos (mit „Neu“, öffnen = gelesen) und Abenteuer-Pass je Kind, Werkzeuge, Hilfe, Einstellungen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Einstellungen              | `/einstellungen`                                                                                                                                                                                                           | Familie, Benachrichtigungen, Theme-Vorschau, Datenexport (deaktiviert). Die Foto-Zustimmungen F1–F7 stehen seit D2 im Stammblatt.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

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
- **Funktionen selbst bauen.** Die Links zu den offiziellen Jungschar-Angeboten stehen gesammelt in der Anleitung unter „Offizielle Angebote“, nicht mehr auf jeder Seite. So bleiben die Seiten übersichtlich (geändert am 30. November 2026).
- **Seiten übersichtlich halten:** Hinweise gehören in Anleitung, Datenschutz oder Impressum, Legenden in einen ⓘ-Dialog. Nicht zu viel Text auf einmal (30. November 2026).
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
