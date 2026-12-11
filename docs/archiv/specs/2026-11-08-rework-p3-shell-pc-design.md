# Rework 2.0, P3: Shell PC

**Stand:** 8. November 2026 · **Grundlage:** Brief §5.2, §5.3, §17; Rework-Audit §4, §8, §9; P2-Spezifikation. Im Brainstorming vom 8.11. gab es 6 Fragen. Alle wurden mit der Empfehlung beantwortet. Bei der ersten wünschte sich die Projektleitung ausdrücklich die bedienfreundlichste Lösung, auch wenn sie mehr Arbeit macht.

## 1. Entscheidungen

1. **Eigene Kategorieübersichten** nach dem Muster von `/aktivitaeten`, neu: `/mein-bereich`, `/entdecken` und `/organisation`. Für jeden Unterpunkt gibt es eine Karte mit kurzer Live-Vorschau.
   - Hat eine Kategorie nur einen Punkt (Jugend: „Meine Daten“), führt der Kategoriename direkt zu diesem Punkt. Eine Übersicht mit nur einer Karte gibt es nicht.
   - Den Leitungsraum als Ziel für „Organisation“ haben wir verworfen: Er ist das Dashboard, und zwei Menüpunkte mit demselben Ziel verwirren.
   - Am Handy verlinken die Kategorietitel der Menüseite `/mehr` auf dieselben Übersichten.
2. **Icon-Leiste (Zustand 2):** Jeder Unterpunkt erscheint als eigenes Icon, die Kategorien sind durch dünne Linien getrennt. Der Name steht im Tooltip und im `aria-label`. Klappen gibt es hier nicht, ein Klick führt direkt ans Ziel.
3. **PC-Kopfleiste jetzt:** schmal und mitlaufend. Links sitzt der Knopf „Navigation“, rechts der Icon-Knopf Hilfe & Schutz als Platzhalter für Glocke und Profilbild (P4/P5). Es gibt keinen Kontonamen. Dabei wird behoben, dass die Handy-Kopfleiste wegscrollt.
4. **Bedienung:**
   - Unten in der Leiste wechselt « bzw. » zwischen offen und Icon-Leiste.
   - Der Knopf „Navigation“ in der Kopfleiste blendet die Leiste aus und ein. Sie kommt im zuletzt gewählten Zustand (offen oder Icon-Leiste) zurück.
   - Die Wahl merkt sich das Gerät. Ohne eigene Wahl gilt: ab 1200 px offen, von 960 bis 1199 px Icon-Leiste.
5. **Aufgeklappte Kategorien:** Beim ersten Besuch sind alle offen. Was man zuklappt, merkt sich das Gerät. Betritt man eine Kategorie, öffnet sie sich automatisch. Danach lässt sie sich wieder zuklappen, kein Knopf bleibt ohne Wirkung.
6. **Bis P4 unverändert unten in der Leiste:** Konto (`Angemeldet`), Testdaten-Hinweis, Rollenschalter, Hilfe & Schutz und Einstellungen. In der Icon-Leiste werden sie zu Icons (siehe §3.2), der Testdaten-Hinweis wandert dann in die Kopfleiste (§4).

## 2. Gliederung (Daten)

Die neue reine Funktion `pcKategorien(rolle, mitFamilie, werkzeuge)` in `lib/navigation.ts` ersetzt `seitenNavigation`. `pcNavigation` wird nicht mehr gebraucht und fällt weg.

- Sie nutzt dieselben Bausteine wie `menueNavigation`: `familienEintraege`, `ichEintraege`, `entdecken`, `werkzeugEintraege`, `reihenfolge`. So können PC und Handy nicht auseinanderlaufen.
- Die Rolle kommt wie bisher aus `navRolle()` und `kontoSicht()`, nie aus der wirkenden Rolle (#79). Die Werkzeuge kommen aus `leitungsWerkzeuge(ich())`, aber nur, wenn die Rolle Leitung ist und `kontoSicht().leitung` gesetzt ist (wie auf `/mehr`).

Rückgabe: `PcBlock[]`, ein Block ist entweder ein einzelner Punkt ohne Kategorie oder eine Kategorie mit `{ id, titel, pfad, icon, eintraege }`. Der `pfad` ist die Übersicht. Hat die Kategorie nur einen Eintrag, ist der `pfad` dessen Pfad.

| Block                | Inhalt                                                 | Übersicht                                    | sichtbar                                 |
| -------------------- | ------------------------------------------------------ | -------------------------------------------- | ---------------------------------------- |
| Start / Leitungsraum | `/` bzw. `/leitung`                                    | –                                            | immer                                    |
| Kalender             | `/kalender`                                            | –                                            | immer                                    |
| Aktivitäten          | Aktionen, Minis                                        | `/aktivitaeten`                              | immer                                    |
| Mein Bereich         | Meine Kinder, Infos, Abenteuer-Pass · bzw. Meine Daten | `/mein-bereich` · bzw. direkt `/mehr/kinder` | Eltern, Leitung mit Eltern-Konto, Jugend |
| Entdecken            | Galerie, Spielesammlung, Fundbüro                      | `/entdecken`                                 | immer                                    |
| Organisation         | Werkzeuge nach `leitungsWerkzeuge`                     | `/organisation`                              | Leitung mit mindestens einem Werkzeug    |

Leere Kategorien fallen weg. Die bisherigen Gruppentitel „Werkzeuge“, „Familie“ und „Ich“ entfallen.

**Aktiv-Markierung am PC:**

- „Leitungsraum“ ist in der Seitenleiste nur auf `/leitung` selbst aktiv (`exakt`), die Werkzeuge auf ihren eigenen Seiten. So leuchten nie zwei Punkte gleichzeitig.
- `/leitung/abzeichen`, `gruppen`, `info` und `termine` sind nur Weiterleitungen auf `gruppe` bzw. `planen`, sie brauchen keine Zuordnung. Unterseiten wie `/leitung/gruppe/[kind]` markieren ihr Werkzeug über den Präfix.
- Eine Kategorie gilt als aktiv, wenn ihre Übersicht oder einer ihrer Einträge aktiv ist.
- Die untere Handy-Leiste bleibt wie in P2. `/mein-bereich`, `/entdecken` und `/organisation` kommen dort in `auch` von „Menü“.

**Vollständigkeit:** Ein Unit-Test prüft für jede Rolle, dass jedes Ziel der alten `seitenNavigation` und der `menueNavigation` auch in `pcKategorien` (plus Fußpunkte) vorkommt. So geht kein Zugang verloren (Brief §5.2).

## 3. Seitenleiste

### 3.1 Zustand

Der Store `lib/shell/leiste.svelte.ts` (Svelte-5-Runen) hält zwei Werte:

- `modus: 'offen' | 'kompakt' | 'aus'`, dazu den zuletzt sichtbaren Modus für das Wiedereinblenden
- `zu: Set<string>`, die vom Nutzer zugeklappten Kategorie-IDs

Er speichert in `localStorage` unter `jh.leiste`. Lesen und Schreiben stehen in try/catch: Ohne Speicher gelten die Standardwerte, und nichts bricht. Solange keine eigene Wahl gespeichert ist, folgt der Standard der Fensterbreite (`matchMedia('(min-width: 1200px)')`). Unter 960 px gibt es keine Seitenleiste, der Zustand bleibt dann unberührt.

### 3.2 Darstellung

- **Offen (272 px):**
  - Oben die Marke wie heute.
  - Die Einzelpunkte Start/Leitungsraum und Kalender.
  - Jede Kategorie hat eine Kopfzeile mit Icon und Name als Link zur Übersicht, mit `aria-current`, wenn man auf der Übersicht ist. Daneben sitzt ein eigener Pfeil-Knopf mit 44 × 44 px, `aria-expanded`, `aria-controls` und dem Label „{Name} aufklappen/zuklappen“. Bei einer Kategorie mit nur einem Punkt gibt es keinen Pfeil.
  - Die Einträge stehen leicht eingerückt darunter.
  - Unten wie heute Konto, Rollenschalter, Hilfe & Schutz und Einstellungen. Darunter der Knopf « „Icon-Leiste“.
- **Kompakt (72 px):**
  - Oben das Logo ohne Text.
  - Danach alle Punkte als Icon-Links (44 × 44 px), zwischen den Kategorien jeweils eine Trennlinie. Kategorie-Kopfzeilen gibt es hier nicht.
  - Tooltip (`title`) und `aria-label` mit dem Namen. Der aktive Punkt ist wie heute mit Fläche markiert.
  - Unten Hilfe & Schutz (gelb), Einstellungen und ein Konto-Icon. Das Konto-Icon wechselt in den offenen Modus, damit Kontowechsel und Ausloggen erreichbar bleiben. Ganz unten ».
- **Aus:** Die Leiste wird nicht gerendert, das Raster hat nur noch die Inhaltsspalte.
- Kein `transform` bei Hover oder Active auf Klickzielen. Der Breitenwechsel ist eine kurze `grid-template-columns`-Transition, die bei `prefers-reduced-motion` ausbleibt.
- Die Leiste bleibt `position: sticky` mit voller Höhe und scrollt intern, wenn sie zu lang wird.

## 4. Kopfleiste

- Aus `KopfleisteHandy.svelte` wird `Kopfleiste.svelte` für beide Größen. Sie steht in `AppRahmen` außerhalb von `.nur-handy` bzw. in der Inhaltsspalte und ist wirklich `position: sticky; top: 0`. Damit scrollt sie am Handy nicht mehr weg.
- **Handy:** Inhalt wie in P2 (Wortmarke, Testversion, rechts Hilfe & Schutz).
- **PC:**
  - Links der Icon-Knopf „Navigation“ mit `aria-label` „Navigation ausblenden“ bzw. „Navigation einblenden“, `aria-expanded` und `aria-controls` auf die Seitenleiste.
  - Ist die Leiste aus, steht daneben die Wortmarke. Der Hinweis „Testversion“ steht in der Kopfleiste, sobald die Leiste nicht offen ist (kompakt oder aus), weil die Icon-Leiste keinen Platz dafür hat. Im offenen Modus steht beides in der Leiste. (Nachgezogen nach dem Review, 8.11.)
  - Rechts Hilfe & Schutz als Icon-Knopf. Kein Kontoname.
- Höhe ca. 56 px, Hintergrund und Tokens wie die Handy-Kopfleiste, keine zweite Navigationsleiste.

## 5. Übersichtsseiten

Alle drei folgen dem Muster von `routes/aktivitaeten/+page.svelte`: `SeitenKopf`, Karten mit Icon, Name, Kurzbeschreibung (die `hinweise` aus `navigation.ts`), einer Vorschauzeile und einem Chevron. Die Karten kommen aus `pcKategorien` bzw. denselben Bausteinen und werden nicht von Hand doppelt gepflegt.

- **`/mein-bereich`** (Eltern, GL mit Eltern-Konto): Vorschau Anzahl der Kinder, Anzahl ungelesener bzw. aktueller Infos, Abzeichen insgesamt. Für Jugend gibt es keinen Link hierher. Ruft eine Jugend die Seite direkt auf, zeigt sie die eine Karte „Meine Daten“. Andere Rollen bekommen den leeren Zustand mit `Leer` und einem Hinweis.
- **`/entdecken`** (alle): Galerie (Anzahl sichtbarer Alben), Spielesammlung (Anzahl Spiele), Fundbüro (Anzahl offener Fundstücke).
- **`/organisation`** (Leitung): je Werkzeug eine Karte, Vorschau aus vorhandenen Zählern, z. B. offene Anfragen in der Verwaltung, wartende Tausche im Minis-Dienstplan, offene Anmeldungen. Ohne Werkzeug erscheint statt der Karten der leere Zustand mit dem Hinweis, dass diese Seite der Leitung vorbehalten ist. Die Rechte prüft die Seite selbst, nicht nur die Navigation.
- **Regel für Vorschauen:** Nur Zahlen, die vorhandene Selektoren bzw. Funktionen schon liefern (`lib/demo/*`, `lib/leitung.ts`). Gibt es keine, bleibt die Kurzbeschreibung ohne Zahl. Für P3 wird keine neue Fachlogik gebaut.
- **Menüseite `/mehr`:** Die Kategorietitel „Mein Bereich“, „Entdecken“ und „Organisation“ werden Links zur jeweiligen Übersicht. Das gilt nicht für „Konto & Hilfe“ und nicht für „Mein Bereich“ mit nur einem Eintrag. Sonst bleibt die Seite unverändert.

## 6. Barrierefreiheit

- Die Seitenleiste ist `nav aria-label="Hauptnavigation"`. Im Modus aus ist sie nicht im DOM, und der Knopf „Navigation“ zeigt das per `aria-expanded="false"` an.
- Alle Klickziele sind mindestens 44 × 44 px groß, mit sichtbarem Fokus. Die Reihenfolge der Tab-Taste folgt der Optik.
- Nach dem Umschalten bleibt der Fokus auf dem auslösenden Knopf bzw. landet auf dem Gegenknopf, wenn der Knopf wegfällt.
- „Zum Inhalt springen“ bleibt.

## 7. Tests

- **Unit (vitest):**
  - `pcKategorien` für alle 10 Rollen der Matrix (`archiv/design-rework-2.0/matrix.md`), inklusive Markus (nur Minis → Organisation nur mit Dienstplan) und Katrin (GL + Mutter → Mein Bereich).
  - Vollständigkeit der Routen (§2).
  - Aktiv-Logik: Leitungsraum exakt, Unterseiten-Zuordnung, Kategorie aktiv.
  - Store: Standard nach Breite, Merken, Wiedereinblenden im letzten Modus, kaputter bzw. fehlender `localStorage`.
- **E2E (Playwright, nur betroffene Dateien lokal, voller Lauf in CI):**
  - drei Zustände umschalten, nach dem Neuladen bleibt der Zustand
  - Kategorie zuklappen (bleibt nach dem Neuladen), aktive Kategorie öffnet sich trotzdem
  - Kategoriename führt zur Übersicht
  - Tastaturbedienung der Pfeile
  - Icon-Leiste: Namen per `aria-label` erreichbar
  - `/organisation` als Eltern zeigt den Hinweis
  - Handy 390 px: Kopfleiste bleibt beim Scrollen sichtbar, Menü-Kategorietitel verlinken die Übersichten
- **Sichtprüfung:** in Brave (PC, alle drei Zustände, Leitung und Eltern), 390 px mit Playwright.

## 8. Nicht in P3

- Profilmenü, Glocke und Footer (P4/P5). Konto und Rollenschalter wandern erst mit P4 aus der Leiste.
- Keine Änderung an den Leitungswerkzeugen selbst und an den Inhalten von `/aktionen`, `/minis` usw.
- Keine Speicherung der Leisten-Wahl im Konto (später mit Backend #38 möglich).
