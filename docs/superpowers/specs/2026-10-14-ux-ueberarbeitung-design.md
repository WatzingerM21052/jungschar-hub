# UX-Überarbeitung: übersichtlicher, verständlicher, alles umkehrbar

**Datum:** 14. Oktober 2026 · **Status:** vom Projektinitiator im Gespräch abgestimmt (Entwürfe in der Design-Vorschau). Diese Spezifikation fasst das Ergebnis zusammen.

## Ziel

Der Jungschar-Hub soll einfacher zu bedienen sein:

- **Weniger auf einmal:** Jede Seite zeigt das, was man dort braucht. Details kommen erst, wenn man hingeht oder aufklappt.
- **Klare Rollen:** Es ist immer erkennbar, wer angemeldet ist und um welches Kind oder welche Gruppe es geht.
- **Alles umkehrbar:** Jede Aktion lässt sich rückgängig machen, entfernen oder zurücknehmen.
- **Weniger Rückfragen:** Rückfragen gibt es nur noch dort, wo andere betroffen sind.

Nicht Teil davon:
- Backend (#38)
- Datenschutz-Einstellungen der Eltern (#44, nur gemeinsam mit dem Projektinitiator)
- dunkles Theme (#41)

---

## 1. Rahmen und Navigation

### 1.1 Leisten bündig am Rand

- **Handy:** Kopfleiste oben und Navigationsleiste unten gehen über die volle Breite, ohne Abstand und ohne runde Ecken außen.
- **Handy, untere Leiste:** Sie berücksichtigt `safe-area-inset-bottom`.
- **PC:** Die Seitenleiste sitzt bündig links, über die volle Höhe, ohne Abstand und ohne äußere Rundung. Sie scrollt in sich, wie heute.

### 1.2 Navigation je Kontoart (Variante A)

Man sieht immer nur die Navigation der eigenen Rolle.

| Kontoart | Handy, untere Leiste (5 Punkte) | PC-Seitenleiste |
|---|---|---|
| Elternteil | Start · Kalender · Aktionen · Minis · Mehr | dieselben Punkte, darunter „Werkzeuge“ (Spiele, Fundbüro, Galerie) |
| Jugendliche*r ab 14 | Start · Kalender · Aktionen · Minis · Mehr | wie Elternteil |
| Leiter*in | **Leitungsraum** · Kalender · Aktionen · Minis · Mehr | dieselben Punkte wie Elternteil, nur „Leitungsraum“ statt „Übersicht“ |

> **Geändert am 16. Oktober 2026 (Wunsch des Projektinitiators):** Die Leitung bekommt keine eigene Leiste mehr mit vielen Punkten, sondern nur **einen** zusätzlichen Punkt „Leitungsraum“ an erster Stelle. Die Navigation bleibt sonst für alle gleich.

Gemeinsam für alle Kontoarten:
- „Hilfe & Kinderschutz“ und „Einstellungen“ sind immer erreichbar: am PC unten in der Seitenleiste, am Handy über den Hilfe-Knopf oben bzw. „Mehr“.
- Weiterhin gilt: kein Menüpunkt pro Termin oder Aktion.

### 1.3 Leitungsraum: 7 → 5 Bereiche

| Neu | enthält (bisher eigene Seiten) |
|---|---|
| **Leitungsraum** `/leitung` | Bitte erledigen, nächste Gruppenstunde, Gut zu wissen |
| **Gruppe** `/leitung/gruppe` | Anwesenheit, Kinder (mit Notfallkarte und Abzeichen je Kind), Abzeichen vergeben |
| **Planen** `/leitung/planen` | Termine (anlegen, absagen, löschen) und Infos an die Gruppe (schicken, zurückziehen) |
| **Minis** `/leitung/minis` | Tausche, Dienstplan (wie bisher) |
| **Aktionen** `/leitung/aktionen` | Anmeldungen und Küche (wie bisher) |

- **Keine zweite Navigationsleiste** im Leitungsraum (Wunsch vom 16. Oktober 2026). Die Startseite des Leitungsraums ist eine eigene, lebendige Seite: „Bitte erledigen“, dann große Karten „Deine Bereiche“ mit dem aktuellen Stand und Schnellwegen, dann die nächsten 7 Tage.
- Jede Unterseite hat oben nur einen Rücklink „← Leitungsraum“.
- Innerhalb **eines** Bereichs darf es einen Segment-Umschalter geben (z. B. Gruppe: Anwesenheit / Kinder / Abzeichen), aber nie eine Leiste zu allen Bereichen.
- Alte Pfade (`/leitung/gruppen`, `/leitung/termine`, `/leitung/info`, `/leitung/abzeichen`) leiten auf die neuen um.

### 1.4 Konto wechseln (nur Testversion)

Der Schalter heißt „Du siehst die App als“ und hat drei Werte:
- Elternteil (Familie Berger)
- Jugendliche*r (Sophie, 15)
- Leiter*in (Katrin)

Im Echtbetrieb ergibt sich die Rolle aus der Anmeldung. Die Kopfleiste zeigt immer, wer angemeldet ist: Name bzw. „Familie Berger“, bei der Leitung zusätzlich die Gruppe.

---

## 2. Kontenmodell sichtbar machen (laut Konzept Kap. 4 und 10)

- **Elternkonto:**
  - Eine Familie, mehrere Kinder. Kinder unter 14 haben kein eigenes Konto.
  - Oben eine Kinder-Leiste mit „Alle Kinder“ und einem Eintrag je Kind. Jedes Kind hat eine eigene Farbe und ein Initial, dazu seine Gruppen (z. B. „Jonas · Füchse + Minis“).
  - Ein Tipp auf ein Kind filtert die Startseite und den Kalender auf dieses Kind.
- **Kinder in mehreren Gruppen:**
  - Jeder Eintrag trägt das Kind (Farbe und Initial) und die Gruppe, aus der er kommt, z. B. „Jonas · Minis“ beim Gottesdienst und „Jonas · Gruppe Füchse“ bei der Gruppenstunde.
  - In den Fantasiedaten ist Jonas Fuchs **und** Mini.
- **Jugendliche ab 14 (Sophie, 15, Mini):** eigenes Konto. Sie sehen nur die eigenen Termine, die eigenen Dienste und die Tauschbörse, keine Kinder-Leiste.
- **Leiter*in:**
  - Die Kopfleiste zeigt „Katrin · Leitung Füchse“.
  - Wer mehrere Gruppen leitet, bekommt oben im Bereich „Gruppe“ einen Gruppenwechsel. Für die Testversion bleibt es bei einer Gruppe, der Datenaufbau erlaubt aber mehrere.
- **Gleiche Vornamen:**
  - Listen zeigen den Vornamen.
  - Kommt ein Vorname in **derselben Liste** mehrfach vor, wird automatisch der Anfangsbuchstabe des Nachnamens angehängt („Anna B.“, „Anna K.“).
  - Den vollen Nachnamen sieht nur die Leitung der eigenen Gruppe in der Kind-Detailansicht.
  - Eine gemeinsame Funktion `anzeigeNamen()` gilt überall. Die Fantasiedaten enthalten zwei Annas.

---

## 3. Seitenaufbau: „Als Nächstes + Bitte erledigen“

Gilt sinngemäß für alle Startseiten und Übersichten:

1. **Als Nächstes:** groß nur der eine nächste Termin bzw. Dienst, mit Kind und Gruppe.
2. **Bitte erledigen (n):** kurze Liste mit **Pflichten**. Ein Tipp führt direkt zur Stelle. Beispiele:
   - Eltern: Dienst bestätigen, neue Info lesen
   - Leitung: Tausch bestätigen, Anwesenheit eintragen
3. **Freiwillig / Gut zu wissen:** leiser und getrennt, z. B. „Lager 2027: Anmeldung offen“ oder „2 Mini-Dienste frei“. Freiwilliges steht nie unter „Bitte erledigen“.
4. **Alles Weitere** steht in seinem eigenen Bereich und nicht auf der Startseite: weitere Termine, Abenteuer-Pass, ältere Infos. Am Ende steht höchstens ein Link wie „Alle Termine im Kalender ›“.
   - Den Abenteuer-Pass gibt es dann unter „Mehr“ bzw. beim jeweiligen Kind.
5. **Infos der Leitung:**
   - Eine neue Info ist ein Punkt unter „Bitte erledigen“.
   - Antippen öffnet sie, danach gilt sie als gelesen.
   - Alle Infos stehen in einer Liste „Infos“ unter „Mehr“.

Andere Seiten (Kalender, Minis, Aktionen, Leitungsbereiche) bekommen dieselbe Ordnung:
- oben das Wichtigste
- Unter-Tabs statt langer Seiten
- Details aufklappbar oder auf einer eigenen Detailansicht

---

## 4. Rückgängig, Entfernen, Zurücknehmen

### 4.1 Sofort ausführen + „Rückgängig“

Ohne Rückfrage. Danach erscheint unten eine Meldung mit „Rückgängig“ (ca. 8 Sekunden, mit Zeitbalken, pausiert bei Fokus oder Hover). Das gilt für:

- Anwesenheit abhaken (speichert automatisch)
- Dienst einteilen oder freigeben
- Fundstück austragen
- Galerie-Sichtbarkeit ändern, **außer auf „Öffentlich“**: Das läuft weiter mit Rückfrage und Warnhinweis
- Eltern: Dienst zusagen („Bin da“), Tausch anfragen oder zurückziehen, „Ich kann übernehmen“, „Das gehört uns“

### 4.2 Rückfrage bleibt, wenn andere betroffen sind

- Info schicken / zurückziehen
- Termin anlegen, absagen, Absage zurücknehmen, löschen
- Tausch bestätigen / ablehnen
- Abzeichen vergeben / entfernen (die Familie sieht es)
- Galerie auf „Öffentlich“

### 4.3 Später entfernen oder zurücknehmen

| Was | Wo | Wie |
|---|---|---|
| Abzeichen | Kind-Detail (Gruppe → Kinder → Kind) | „⋯“ → „Abzeichen entfernen“ |
| Abgesagter Termin | Planen → Termine | „Absage zurücknehmen“ |
| Selbst angelegter Termin | Planen → Termine | „⋯“ → „Termin löschen“ |
| Gesendete Info | Planen → Infos | „⋯“ → „Info zurückziehen“, verschwindet bei den Familien |
| Bestätigter Tausch | Minis → Dienstplan | den Dienst neu einteilen (mit Rückgängig) |
| Anwesenheit | Gruppe → Anwesenheit | einfach wieder umschalten |
| Ausgetragenes Fundstück | – | nur direkt danach per Rückgängig (das Foto wird beim Austragen gelöscht) |

### 4.4 Technik

- Jede Zustandsänderung in `zustand.svelte.ts` hat eine Umkehrfunktion, z. B. `abzeichenEntfernen`, `absageZuruecknehmen`, `terminLoeschen`, `infoZurueckziehen`.
- `melden(text, { rueckgaengig })`: Die Meldung bekommt einen optionalen Rückgängig-Knopf. Ein Klick darauf ruft die Umkehrfunktion auf.
- Die Meldung ist eine `role="status"`-Region, der Knopf ist per Tastatur erreichbar. Die Meldung verschwindet nicht, solange der Knopf den Fokus hat.

---

## 5. Einheitliche Knopf-Sprache

| Art | Aussehen | Regel |
|---|---|---|
| Hauptaktion | gefüllt, Petrol | höchstens eine pro Bereich |
| Nebenaktion | weiß mit Rahmen | z. B. „Abbrechen“ |
| Leise Aktion | unterstrichener Text, Petrol | z. B. „Absage zurücknehmen“ |
| Entfernen / Zurückziehen | Text oder Knopf in Rot | direkt am Eintrag oder im „⋯“-Menü |
| Mehr-Menü „⋯“ | kleines Menü am Eintrag | für seltene Aktionen pro Eintrag |

Umsetzung als eine gemeinsame Komponente `Knopf.svelte` (Varianten `haupt`, `neben`, `leise`, `gefahr`) und `MehrMenue.svelte`. Die vielen Knopf-Stile in den einzelnen Seiten fallen weg. Weiterhin gilt:
- Touch-Ziele mindestens 44 px
- `prefers-reduced-motion` wird beachtet

---

## 6. Bereits erledigt (vorab, PR #49)

Auf der Hilfe-Seite gibt es keinen Anruf-Knopf und keinen `tel:`-Link mehr. Die Nummern stehen nur noch zum Lesen da.

---

## 7. Tests

- **Unit:**
  - jede Umkehrfunktion (vorher → Aktion → Umkehr → wieder wie vorher)
  - `anzeigeNamen()` (eindeutig, doppelt, dreifach, gleiche Initialen)
  - Filter nach Kind
- **E2E (Handy + PC):**
  - Navigation je Kontoart, mit genau 5 Punkten in der unteren Leiste
  - Rückgängig in der Meldung
  - Entfernen über „⋯“
  - Rückfragen nur in den Fällen aus 4.2
  - Weiterleitung der alten Leitungspfade
  - „scrollt nicht seitwärts“ für alle Seiten
  - Leisten bündig, also Abstand 0 zum Rand
- **Optisch:** Brave am PC und Playwright bei 390 px.

## 8. Reihenfolge der Umsetzung (je ein PR)

1. **Grundlagen:**
   - `Knopf`, `MehrMenue`
   - Meldung mit Rückgängig
   - `anzeigeNamen()`
   - Umkehrfunktionen im Zustand
2. **Rahmen:** bündige Leisten, Navigation je Kontoart, Kontowechsel mit drei Rollen, Kopfleiste mit angemeldeter Person.
3. **Kontenmodell und Daten:** Kinder-Leiste und Farben, Jonas in zwei Gruppen, Sophie (15), zwei Annas.
4. **Startseiten:** „Als Nächstes + Bitte erledigen“ für Eltern, Jugendliche und Leitung. Infos-Liste unter „Mehr“.
5. **Leitungsbereich 7 → 5:** mit Unter-Tabs, Kind-Detail und Weiterleitungen.
6. **Familienseiten:** Kalender, Minis, Aktionen, Fundbüro, Galerie auf die neue Ordnung und die Rückgängig-Logik umstellen.
7. **Doku:** STAND.md und Datenschutz-Prüfliste (gleiche Vornamen, Nachnamen-Sichtbarkeit, Info zurückziehen).
