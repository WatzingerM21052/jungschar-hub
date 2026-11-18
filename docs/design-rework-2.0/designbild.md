# Designbild und Designplan

**Stand:** 16. November 2026 · **Status:** freigegeben am 17.11. (Entscheidungen in §9) · **Anlass:** Rückmeldung vom 16.11. (Karten mit einer spitzen Ecke, Minis-Seiten wirken leblos und vollgepackt, Anwesenheit wird bei vielen Kindern unübersichtlich, Grafiken wirken zufällig).

**Entwurfsfläche (privat):** <https://claude.ai/artifact/KSZ6JzshkSYPAZTRBd3vzW> mit sechs Flächen: Grundlagen, Grafikserie, Dialoge und Zustände, Minis für Familien (Handy), Minis-Dienstplan (PC), Anwesenheit (Handy, antippbar). Am 18.11. kamen in einer eigenen Reihe neun Flächen für D6 dazu (Entwurf vom 18.11., Freigabe durch den Projektinitiator offen). Die sechs ersten Flächen blieben dabei unverändert. Neu sind: Grafikserie Teil 2 (V9 bis V21), Aktionen (Handy), Aktion im Detail (Handy), Kind hinzufügen in drei Schritten (Handy), Spielesammlung (PC), Verwaltung mit Anfragen (PC), Aktionen der Leitung (PC), Stammblatt eines Kindes (PC) und Minis für Familien zweispaltig (PC, §3).

Dieses Dokument ergänzt den [Designbrief](designbrief.md) und die [Art Direction](art-direction.md). Es ändert weder Farben noch Schrift. Es legt fest, wie jede Seite aufgebaut ist, welche Grafik wohin gehört und in welcher Reihenfolge umgebaut wird.

## 1. Das Bild in einem Satz

**Ein Lagerplatz am Sommermorgen: ruhig, warm, aufgeräumt.** Jede Seite hat denselben Aufbau, jede Karte dieselbe Form, jede Grafik stammt aus einer Serie.

Sechs Regeln gelten auf jeder Seite, in jedem Dialog:

1. **Eins zuerst.** Oben steht die Antwort auf die Frage „Was ist jetzt für mich dran?“.
2. **Weniger zeigen.** Ab sechs gleichartigen Einträgen gibt es Suche, Filter oder „weitere anzeigen“.
3. **Gleiche Abstände.** 8 px in der Zeile, 16 px in der Karte, 24 px zwischen Karten, 32 px zwischen Abschnitten.
4. **Zeichen statt Sätze.** Status ist Icon plus Wort. Die Erklärung steht hinter dem ⓘ.
5. **Eine Grafik je Ansicht.** Sie kommt aus der Serie, wird nie gestreckt und liegt nie hinter Text.
6. **Gleich hoch, gleich breit.** Karten einer Reihe enden auf einer Linie, Knöpfe stehen unten.

## 2. Bausteine

| Baustein | Festlegung |
|---|---|
| Farbe | Wie in `tokens.css`. Petrol führt, Sand und Ocker sind die zweite Fläche, Gelb ist Akzent. Status trägt immer Icon und Wort |
| Schrift | DM Serif Display für Seitentitel (40 px, Handy 30 px) und Kartentitel (22 px). DM Sans für alles andere: 17 fett, 16, 13, Überzeile 12 fett gesperrt |
| Form | Karte 26 px, Kachel und Feld 16 px, Knopf 14 px, Chip und Reiter als Pille. **Alle vier Ecken sind immer gleich.** `--radius-blatt-a` und `-b` sind seit dem 16.11. gleich `--radius-gross` |
| Ebenen | **Bühne** (Farbfläche Petrol 100, eine je Seite, mit Vignette), **Karte** (weiß, feine Linie, kein Schatten), **Zeile** (in der Karte, ab 44 px hoch, mit Pfeil, wenn sie wohin führt) |
| Knöpfe | Ein gefüllter Knopf je Ansicht. Nebenaktionen als Umriss, Text oder Icon-Knopf mit Namen. Kein `transform` bei Hover |
| Datumsmarke | Kleines Feld (48 × 52 px, Radius 12) mit Wochentag und Tag. Bei den Minis trägt es die Farbe der Kirchenjahreszeit, die Zeit steht zusätzlich als Text daneben |
| Namensmarke | Kreis mit Anfangsbuchstaben plus Vorname. Ersetzt Namenslisten mit Beistrichen, wo Platz ist |

## 3. Seitenschablone

Jede Seite besteht aus höchstens vier Teilen, immer in dieser Reihenfolge:

1. **Kopf:** Titel, ein Satz, höchstens eine Hauptaktion. Reiter stehen direkt darunter.
2. **Bühne:** das Eine, das jetzt zählt. Text links, Vignette rechts (96 px am Handy, 128 px am PC). Gibt es nichts, steht dort der Leerzustand.
3. **Abschnitte:** jeder mit Überzeile und einer Karte oder einem Raster. Höchstens drei Abschnitte sind offen, Weiteres liegt in Zeilen mit Pfeil.
4. **Fuß:** die Landschaft, auf allen Seiten gleich.

Am PC stehen ab 960 px zwei Spalten: links die Arbeit (zwei Drittel), rechts Bühne und Überblick (ein Drittel). Am Handy steht die Bühne oben.

## 4. Grafikserie

### 4.1 Drei Größen

| Größe | Maß | Wo | Regel |
|---|---|---|---|
| Szene | 1312 × 300, am Handy 390 × 96 | Kopf einzelner Bereiche, Fuß | Mindestens drei Lagen, Ruhezone links oben, `xMidYMid slice` |
| Vignette | 160 × 160, gezeigt in 64 bis 160 px | Bühne, Leerzustand, Karte | Ein Motiv auf einer Bodeninsel |
| Icon | 24 × 24, Strich 1,75 | Knöpfe, Zeilen, Status | Wie bisher aus `lib/icons.ts` |

### 4.2 Bauregeln für Vignetten

- **Raster:** Motiv rund 100 Einheiten breit, mittig, Standlinie bei y = 132.
- **Bodeninsel:** Ellipse 112 bis 124 breit. Draußen Wiese (`#b9d6a8`), drinnen Sand (`#f1e7d2`). Darauf ein Schattenfleck, nach rechts versetzt.
- **Licht:** von links oben. Linke Fläche hell, rechte eine Stufe dunkler.
- **Farbe:** drei bis fünf Töne je Motiv, nur aus der Art Direction §3. Gelb genau einmal je Bild.
- **Linie:** keine Umrisse. Linien nur für Seile, Ketten und Rauch, 1,2 bis 3 Einheiten, runde Enden.
- **Inhalt:** keine Menschen, keine Schrift. Liturgische Geräte schlicht, als Gegenstand, nicht als Symbol.
- **Hintergrund:** Vignetten sind freigestellt. Die Kachel dahinter (Petrol 50, Radius 16) setzt die Seite.

### 4.3 Motivkatalog

Gezeichnet auf der Entwurfsfläche:

| Nr. | Motiv | Beschreibung | Einsatz |
|---|---|---|---|
| V1 | Zelt | Firstzelt aus hellem Stoff, Schattenseite rechts, dunkler Eingang mit zurückgeschlagener Plane, Mast mit gelbem Wimpel, zwei Abspannseile mit Heringen | Aktionen, Lager, Leerzustand „keine Aktion“ |
| V2 | Wegweiser | Holzpfosten mit Kappe, zwei leere Pfeilbretter (rechts oben, links unten), je ein Nagel, zwei Steine am Fuß | Hilfe, Anleitung, „Seite nicht gefunden“ |
| V3 | Lagerfeuer | Zwei gekreuzte Scheite, Steinring aus sieben Steinen, ruhige Flamme mit Kern, dünner Rauchfaden | Leerzustände allgemein, Gruppenstunde |
| V4 | Leuchter | Messingleuchter mit Fuß, Knauf und Tropfteller, helle Kerze, kleine Flamme mit Lichthof | Dekoration (seit D3 nicht mehr für „Du bist dran“, §9.2) |
| V5 | Weihrauchfass | Schale mit Fuß, durchbrochener Deckel, drei Ketten zu einem Ring, zwei Rauchfäden | Minis: Hochfeste im Katalog |
| V6 | Altarglocke | Glocke mit Holzgriff und Klöppel, je Seite zwei gelbe Klangbögen (läutet) | Minis: Vertretung gesucht (jemand braucht Hilfe) |
| V7 | Vortragekreuz | Schlichtes Kreuz auf einem Stab mit Ständer, gelber Punkt in der Mitte | Minis: Plan, Leitung „Diese Woche“ |
| V8 | Gewand | Helles Gewand an einer Hakenleiste, dunkler Halsausschnitt, Kordel | Dekoration (seit D3 nicht mehr für „keine Dienstwoche“, §9.2) |
| V19 | Kalender dran | Monatsblatt mit Wochenraster (ohne Schrift und Zahlen) auf einem Ständer, eine Wochenzeile gelb markiert | Minis: „Du bist dran“ (davor, läuft) |
| V20 | Kalender erledigt | Dasselbe Monatsblatt, grüner Haken als Fläche über der Woche | Minis: „Geschafft“, Reiter „Vertretung“ ohne offene Bitte |
| V21 | Kalender leer | Dasselbe Monatsblatt, nur das leere Raster | Minis: keine Dienstwoche (nichts geplant) |

Seit dem 18.11. ebenfalls auf der Entwurfsfläche (Fläche 7 „Grafikserie Teil 2“, gleiche Bauregeln; Entwurf, Freigabe durch den Projektinitiator offen). V18 bis V21 sind dort unverändert aus `static/bilder/vignetten/` übernommen, V9 bis V17 stehen noch nicht im Skript `tools/bildwelt/bilder.mjs`:

| Nr. | Motiv | Beschreibung | Einsatz |
|---|---|---|---|
| V9 | Rucksack | Leinenrucksack in Ocker, Klappe in Petrol, aufgerollte Decke oben, ein gelber Anhänger | Anmeldung zu Aktionen, Packliste |
| V10 | Laterne | Sturmlaterne mit Bügel, warmes Licht im Glas | Neuigkeiten, Glocke ohne Meldungen |
| V11 | Kompass | Messinggehäuse mit Deckel, Nadel in Petrol und Rot als einziges rotes Detail | Entdecken, Aktivitäten |
| V12 | Ball und Kegel | Lederball, drei Holzkegel, einer liegt | Spielesammlung |
| V13 | Bilderleine | Schnur zwischen zwei Pflöcken, drei leere Bildkarten an Klammern | Galerie ohne Alben |
| V14 | Briefkasten | Holzbriefkasten am Pfosten, gelbe Fahne oben | Feedback, Kontakt |
| V15 | Schlüsselbrett | Brettchen mit zwei Haken, ein Schlüssel mit Anhänger | Einloggen, Konto, Datenschutz |
| V16 | Klemmbrett | Klemmbrett mit leeren Zeilen, Bleistift quer | Leitungsraum, Verwaltung, Anwesenheit |
| V17 | Fundkiste | Wie bisher `fundstuecke/sonst.svg`, an die Bodeninsel angepasst | Fundbüro |
| V18 | Kalenderblatt | Abreißkalender an einem Nagel, leeres Blatt, gelbe Ecke | Kalender ohne Termine |

Szenen:

| Szene | Beschreibung | Einsatz |
|---|---|---|
| Lagerplatz | Die fünf Ebenen der Startseite (besteht) | Start |
| Kirchweg | Sonne links, zwei Hügelketten, kleine blasse Kirche in der zweiten Lage rechts, Waldrand, Wiese mit Weg, vorn Wegweiser und Zelt | Kopf von `/minis` und `/leitung/minis` |
| Dorfrand | Besteht als Kulisse im Leitungsraum | Leitungsraum |
| Fußzeile | Besteht | alle Seiten |

Alle neuen Motive entstehen als Bausteine in `tools/bildwelt/bilder.mjs` (z. B. `leuchter()`, `glocke()`), die Dateien liegen unter `static/bilder/vignetten/`. Der Test `lib/bilder.spec.ts` prüft sie wie bisher. Der Hinweis aus dem Brief §12.1 bleibt gültig: Der Plan teilt Wochen ein, keine liturgischen Aufgaben. Leuchter und Weihrauchfass sind nur Bilder.

## 5. Muster

### 5.1 Dialog

- Aufbau: Titel, ein Satz, Felder, Knöpfe. Der Titel sagt, was passiert („Ich kann nicht“), der Hauptknopf wiederholt das Tunwort („Absagen“).
- PC: 480 px breit, mittig, Hauptknopf rechts unten, Abbrechen links daneben.
- Handy: Blatt von unten mit Griffleiste, Knöpfe volle Breite, Hauptknopf oben.
- Langer Inhalt: Kopf und Knöpfe bleiben stehen, nur die Mitte scrollt.

### 5.2 Leerzustand

Vignette (112 px), ein Titel, ein Satz, höchstens eine Aktion. Kein leerer Kasten, kein „Keine Daten“.

### 5.3 Hinweis und Rückmeldung

Hinweis als Zeile mit Icon (Petrol 50 für Auskunft, Gelb hell für „fehlt noch“, Rot hell für „dringend“), höchstens zwei Zeilen. Rückmeldung nach dem Speichern als kurze dunkle Meldung unten.

### 5.4 Auswahlraster für viele Personen

Dieses Muster ersetzt jede lange Liste mit Kästchen (Anwesenheit, Einteilung, Einladen):

- **Zähler oben:** „5 von 32 da“ mit Balken. Zwei Schnellknöpfe: „Alle da“ und „Zurücksetzen“.
- **Suche und Filter:** Suchfeld, darunter drei Pillen mit Zahl: Alle, Da, Nicht da.
- **Kacheln statt Zeilen:** drei Spalten am Handy, sechs bis acht am PC. Jede Kachel zeigt Kreis mit Anfangsbuchstaben, Vorname und Status als Wort. Antippen wechselt. „Da“ ist grün gefüllt mit Haken, also Farbe, Zeichen und Wort.
- **Zwölf auf einmal:** Darunter „12 weitere anzeigen (noch 20)“. Wer sucht, sieht alle Treffer.
- **Leiste unten:** „5 da · 27 nicht da“, Stand („Noch nicht gespeichert“) und der eine gefüllte Knopf „Speichern“. Sie bleibt beim Scrollen stehen.
- **Egal wie viele:** Bei 8 Kindern passt alles ohne Scrollen, bei 200 führen Suche und Filter zum Ziel. Ab 40 Kindern kommt eine Buchstabenleiste (A bis Z) dazu.

## 6. Minis nach dem Designbild

### 6.1 Für Familien und Kinder (`/minis`)

Heute stehen untereinander: Dienstkarte, Kalender-Knopf mit Erklärtext, zwei Klappzeilen, Abwesenheits-Karte, Verweis. Künftig:

1. **Kopf:** „Minis“, ein Satz, die drei Reiter.
2. **Bühne „Du bist dran“:** Zeitraum groß, „in 6 Tagen · mit Hannah und Jonas“, markierter Kalender (V19) rechts, Icon in der Überzeile. Darunter die Gottesdienste als Zeilen mit Datumsmarke. Knöpfe: „Ich kann nicht“ (Umriss) und Kalender als Icon-Knopf. Der Erklärtext zum Kalender wandert hinter das ⓘ.
3. **Danach:** die nächsten zwei Wochen als Zeilen mit Datumsmarke.
4. **Vertretung gesucht:** nur wenn es eine gibt, mit Altarglocke und dem gefüllten Knopf „Ich übernehme“.
5. **Mehr:** zwei Zeilen: „Wann ich nicht kann“ und „Vergangene Wochen“. Beide öffnen einen Dialog bzw. eine Liste.

Ohne eigene Dienstwoche zeigt die Bühne den Leerzustand mit dem leeren Kalender (V21).

### 6.2 Für die Leitung (`/leitung/minis`)

1. **Kopf:** Titel und ein Satz, der die Lage zusammenfasst („Zwei Dinge warten auf euch“). Reiter: Heute, Plan, Neuer Plan, Minis.
2. **Links „Bitte erledigen“:** eine Karte, jede Sache eine Zeile mit Datumsmarke, Titel, Status-Chip und Knöpfen rechts. Nur „Bestätigen“ ist gefüllt.
3. **Links „Die nächsten Wochen“:** drei Zeilen mit Zeitraum, Namen und Status („vollständig“, „ein Mini fehlt“), darunter „Ganzen Plan ansehen“.
4. **Rechts Bühne „Diese Woche“:** Zeitraum, Anzahl, Namensmarken, Vortragekreuz.
5. **Rechts „Auf einen Blick“:** drei Zahlen (Minis, Teams, geplante Wochen) und „Plan drucken“.

Der Katalog (Regal und Kompakt) bleibt, bekommt aber die Datumsmarken und Abstände aus §2.

## 7. Alle Seiten

| Seite | Bühne | Abschnitte | Grafik | Umbau |
|---|---|---|---|---|
| `/` Start | Nächster Termin oder dringendste Aufgabe | Bitte erledigen, Als Nächstes, Neuigkeiten | Szene Lagerplatz | klein: Abstände, gleiche Kartenhöhen |
| `/kalender` | Heute bzw. nächster Termin | Monat, Liste | V18 im Leerzustand | klein |
| `/aktivitaeten`, `/entdecken` | keine, Kachelraster | Bereiche als gleich hohe Kacheln | V11 | klein |
| `/aktionen` | Nächste Aktion mit Anmeldestand | Offen, Angemeldet, Vergangen (zu) | V1, Titelbilder | mittel |
| `/aktionen/[id]` | Titelbild, Datum, Anmeldeknopf | Infos, Mitbringen, Anmeldung | Titelbild, V9 | mittel |
| `/minis` | Du bist dran | siehe §6.1 | Szene Kirchweg, V6, V19 bis V21 | groß |
| `/galerie` | Neuestes Album | Alben als Raster | V13 im Leerzustand | klein |
| `/spiele` | keine | Suche, Filter, Raster mit zwölf auf einmal | V12 | mittel |
| `/fundbuero` | Zuletzt gefunden | Raster, Filter | V17 | klein |
| `/neuigkeiten` | Neueste Meldung | Liste, ältere zu | V10 | klein |
| `/mehr`, `/mein-bereich`, `/organisation` | keine | Zeilen mit Icon in Gruppen | keine | klein |
| `/mehr/kinder`, `/mehr/kinder/[kind]`, `/mehr/kinder/info/[kind]` | Kind mit offenen Punkten | Stammblatt in Abschnitten, Rest zu | keine | mittel: Karte „Einwilligungen und Rechte“ auf volle Breite |
| `/mehr/kinder/anmelden` | Schrittanzeige | ein Schritt je Ansicht | V9 | mittel |
| `/mehr/pass` | Nächstes Abzeichen | Abzeichen-Raster | Abzeichen | klein |
| `/mehr/infos`, `/hilfe`, `/anleitung` | keine | Fragen als Klappzeilen, Suche | V2 | klein |
| `/feedback` | keine | ein Formular | V14 | klein |
| `/einstellungen`, `/profil`, `/konto` | keine | Zeilen: Erklärung links, Schalter rechts | V15 bei Konto | klein |
| `/einloggen` | Anmeldekarte | eine Karte | V15 | klein |
| `/impressum`, `/datenschutz`, `/nutzungsbedingungen` | keine | Text in schmaler Spalte, Inhaltsverzeichnis | keine | keiner |
| `/leitung` | Bitte erledigen | Als Nächstes, Bereiche | Dorfrand | klein: zwei obere Karten gleich hoch |
| `/leitung/gruppe` | Heutige Stunde: „Wer ist da?“ | Reiter als scrollbare Pillen mit Verlauf am Rand, Kinder als Raster | V16 | groß: Auswahlraster §5.4 |
| `/leitung/gruppe/[kind]` | Kind mit Notfallhinweis | Kontakt, Erlaubnisse, Verlauf | keine | klein |
| `/leitung/minis` | Diese Woche | siehe §6.2 | Szene Kirchweg, V7 | groß |
| `/leitung/aktionen` | Nächste Aktion mit Anmeldestand | Entwürfe, Laufend, Vergangen | V1 | mittel |
| `/leitung/planen` | Nächste Stunde | Ideen, Vorlagen | V3 | klein |
| `/leitung/verwaltung`, `/leitung/verwaltung/protokoll` | Offene Anträge | Suche, Filter, Liste mit „weitere anzeigen“ | V16 | mittel |

## 8. Umsetzung in Paketen

| Paket | Inhalt | Größe |
|---|---|---|
| D1 Bausteine | `Buehne.svelte`, `Datumsmarke.svelte`, `Namensmarke.svelte`, Zeile mit Pfeil, Abstände als feste Klassen; Leerzustand und Dialog angleichen | mittel |
| D2 Vignetten | V4 bis V8 und die Szene Kirchweg ins Skript, V1 bis V3 an die Bodeninsel anpassen | mittel |
| D3 Minis Familien | `/minis` nach §6.1 | mittel |
| D4 Minis Leitung | `/leitung/minis` nach §6.2, Katalog angleichen | groß |
| D5 Anwesenheit | Auswahlraster §5.4 in `/leitung/gruppe`, Reiter mit Verlauf | mittel |
| D6 Übrige Seiten | Tabelle §7 von oben nach unten, V9 bis V18 nach Bedarf | groß, in Teilen |

D1 und D2 zuerst, weil alle anderen sie brauchen. Jedes Paket endet mit der Sichtung bei 390 und 1440 px.

## 9. Entscheidungen (17. November 2026)

1. **Designbild:** freigegeben wie beschrieben (Bühne, eine Kartenform, Vignetten aus einer Serie).
2. **Bilder für die Minis:** liturgische Geräte (V4 bis V8) **und** neutrale Motive (Kirche, Kalenderblatt, Wegweiser) gemischt. Bilder tragen nur eine Bedeutung, wenn sie die Lage selbst zeigen (Kalender markiert = du bist dran, Kalender mit Haken = erledigt, leerer Kalender = nichts geplant, läutende Glocke = jemand braucht Hilfe); sonst sind sie Dekoration. Gleiche Lage = gleiches Bild. Status trägt immer Farbe + Icon + Wort. (Projektinitiator 17.11.)
3. **Anwesenheit:** Foto, wenn erlaubt. Die Kachel zeigt das Foto des Kindes nur, wenn die Foto-Einwilligung das intern zulässt; sonst Kreis mit Anfangsbuchstaben. Steht als Punkt in der [Datenschutz-Prüfliste](../datenschutz-pruefliste.md).
4. **Reihenfolge:** erst D1 bis D5, dann P9f, danach D6.
