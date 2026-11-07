# Rework 2.0, P2: Shell Handy

**Stand:** 7. November 2026 · **Grundlage:** Brief §5.1, §5.3, §9.1, §17; Rework-Audit §4 und §8. Im Brainstorming vom 7.11. gab es 5 Fragen, alle wurden mit der Empfehlung beantwortet.

## 1. Entscheidungen

1. **Menü als eigene Seite** unter der bestehenden Adresse `/mehr`, beschriftet „Menü“. Kein Bottom Sheet. Die Unterseiten `/mehr/kinder`, `/mehr/infos` und `/mehr/pass` bleiben unverändert.
   - Gestaltung nach heutigem Muster (Einstellungen-Listen): Jede Kategorie hat eine kleine Überschrift, darunter eine Karte mit kompakten Zeilen.
   - Eine Zeile besteht aus Icon-Feld, Name, einem leisen Hinweis in einer Zeile und einem Chevron rechts, mindestens 44 px hoch.
   - Beim Tippen ändert sich nur die Fläche, kein `transform`.
2. **Konto & Hilfe bleiben bis P4 im Menü** als letzter Block: Hilfe & Schutz, Einstellungen, Kontowechsel (Testversion, `RollenSchalter`) und Ausloggen. Mit P4 wandern sie ins Profilmenü, der Block fällt dann weg.
3. **Kopfleiste am Handy:** Links stehen die Wortmarke „Jungschar-Hub“ und der Hinweis „Testversion“ (`TestdatenHinweis`), es gibt **keinen Kontonamen**. Rechts sitzt vorerst ein kompakter Icon-Knopf „Hilfe & Schutz“ (44 × 44 px, `aria-label`, keine gelbe Großfläche). P4 und P5 ersetzen ihn durch Glocke und Profilbild.
   - **Für P4 vormerken:** Soll Hilfe & Schutz aus Kinderschutzgründen auch danach direkt sichtbar bleiben? Laut Brief liegt es nur im Profilmenü.
4. **Aktivitäten-Seite `/aktivitaeten`** (neu, Erweiterung nach Brief §17) mit zwei getrennten Karten, Aktionen und Minis, jeweils mit kurzer Vorschau und Leitungs-Links nach Recht (§3.2).
5. **Organisation im Menü** für die Leitung, mit der vollen Liste der Leitungswerkzeuge nach denselben Regeln wie die Karten im Leitungsraum (§3.1).

## 2. Untere Navigation

`hauptNavigation(rolle)` liefert genau **4 Punkte**:

| # | Normale Konten | Leitung       | Pfad            | aktiv auch auf                                                              |
| - | -------------- | ------------- | --------------- | --------------------------------------------------------------------------- |
| 1 | Start          | Leitungsraum  | `/` bzw. `/leitung` | Start nur exakt, Leitungsraum auf allen `/leitung/*`                     |
| 2 | Kalender       | Kalender      | `/kalender`     | –                                                                           |
| 3 | Aktivitäten    | Aktivitäten   | `/aktivitaeten` | `/aktionen/*`, `/minis`                                                     |
| 4 | Menü           | Menü          | `/mehr`         | `/mehr/*`, `/spiele/*`, `/fundbuero`, `/galerie`, `/hilfe`, `/einstellungen` |

- Neues Icon `aktivitaeten` aus Lucide im bestehenden Satz (`lib/icons.ts`). Den Vorschlag mache ich in der Umsetzung, der Suchtest `lib/icons.spec.ts` bleibt grün.
- Die Rolle kommt wie heute aus `navRolle()`, also aus Hauptrolle und Konto und nie aus der wirkenden Rolle. Das Verhalten von #79 (GL zugleich Elternteil, `bereichBetreten`) bleibt unverändert.
- Die Regel „nie ein Menüpunkt pro Termin oder Aktion“ bleibt.

## 3. Menü (`/mehr`)

### 3.1 Datenquelle

Eine Funktion `menueNavigation(…)` in `lib/navigation.ts` liefert die Kategorien als Daten (`{ id, titel, eintraege: NavEintrag[] }[]`). P3 (PC-Seitenleiste) und P4 (Profilmenü) bauen später darauf auf. `mehrNavigation` wird durch sie ersetzt.

Damit die Regeln nicht doppelt gepflegt werden, zieht die Umsetzung die Sichtbarkeitsregeln der Leitungsraum-Karten aus `routes/leitung/+page.svelte` in eine reine Funktion (z. B. `leitungsBereiche(person)` in `lib/verwaltung/` oder `lib/navigation.ts`). Leitungsraum-Karten und Menü nutzen beide diese Funktion. Die Stand-Texte und Schnellzugriffe der Karten bleiben in der Seite.

### 3.2 Kategorien und Sichtbarkeit

| Kategorie                        | Einträge                                                    | sichtbar für                                                                                                                                      |
| -------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mein Bereich**                 | Meine Kinder · Infos · Abenteuer-Pass                       | Eltern; Leitung mit Elternkonto                                                                                                                   |
|                                  | Meine Daten                                                 | Jugend und Mitglieder (Rolle `jugend`)                                                                                                            |
| **Entdecken**                    | Galerie · Spielesammlung · Fundbüro                         | alle                                                                                                                                              |
| **Organisation**                 | Gruppe · Planen · Minis-Dienstplan · Anmeldungen & Küche · Verwaltung (Reihenfolge wie die Leitungsraum-Karten; „Anmeldungen & Küche“ ist `/leitung/aktionen`, im Menü so benannt, damit es nicht wie „Aktivitäten → Aktionen“ klingt) | nur Leitung. Gruppe, Planen und Aktionen nicht bei `nurMinis`, Minis-Plan nur mit `darfMinisFuehren`, Verwaltung nur mit `istVerwaltung`, genau wie heute im Leitungsraum |
| **Konto & Hilfe** (bis P4)       | Hilfe & Schutz · Einstellungen · Kontowechsel · Ausloggen   | alle                                                                                                                                              |

- Eine Kategorie ohne Einträge wird nicht angezeigt, z. B. Mein Bereich für eine GL ohne Elternkonto.
- Das Protokoll bleibt wie heute über die Verwaltung erreichbar und bekommt keinen eigenen Eintrag.
- Die Zeilen-Hinweise übernehmen die heutigen Kachel-Beschreibungen. Für die Organisation-Einträge gibt es kurze neue Hinweise (z. B. „Kinder, Anwesenheit, Abzeichen“), aber keine Zähler (Brief §5.3, Audit R5).
- Kontowechsel und Ausloggen kommen aus dem vorhandenen `RollenSchalter`, nur in die Zeilenoptik eingepasst. Die Logik bleibt unverändert.
- Der Fuß-Satz „Impressum und Datenschutz folgen vor dem Echtbetrieb.“ bleibt, bis P4 den Footer bringt.

## 4. Aktivitäten-Seite (`/aktivitaeten`)

- Seitenkopf „Aktivitäten“ und zwei Karten untereinander, am PC nebeneinander. Die Inhalte werden nicht gemischt (Brief §9.1).
- **Karte Aktionen** (ganze Karte verlinkt auf `/aktionen`):
  - Beschreibung „Ausflüge, Lager, Feste“
  - Vorschau: die erste Aktion der Liste, deren Anmeldung noch nicht beendet ist (`anmeldeStatus` ≠ geschlossen), mit Name und Zeitraum. Aktionen haben kein Datumsfeld, nur `zeitraum` als Text und `anmeldeschluss`. Gibt es keine, steht ein ruhiger Satz „Gerade ist keine Anmeldung offen.“
  - Leitungs-Link „Anmeldungen & Küche“ → `/leitung/aktionen`, nur für Leitung ohne `nurMinis`
- **Karte Minis** (ganze Karte verlinkt auf `/minis`):
  - Beschreibung „Dienstplan und Tausch“
  - Vorschau: der nächste eigene Dienst mit Datum. „Eigene“ heißt dasselbe wie im Reiter „Meine Dienste“ auf `/minis`, also alle Minis aus `meineMinis()`, nicht vergangen, frühester Termin. Diese Ermittlung wird dafür aus `routes/minis/+page.svelte` in eine reine Funktion gezogen (z. B. `naechsterDienst(minis, heute)` in `lib/demo/minis.ts`), und beide Stellen nutzen sie. Bei mehreren eigenen Minis steht der Vorname dabei. Ohne eigene Minis oder ohne kommenden Dienst steht „Kein Dienst eingeteilt“.
  - Leitungs-Link „Plan führen“ → `/leitung/minis`, nur mit `darfMinisFuehren`
- Die Leitungs-Links sind eigene Links in der Karte, nicht in den Kartenlink geschachtelt (gültiges HTML, eigener Fokus).
- Am PC ist die Seite erreichbar und ordentlich gesetzt. In der Seitenleiste ändert sich in P2 nichts (§6).

## 5. Kopfleiste am Handy (`KopfleisteHandy.svelte`)

- Links stehen die Wortmarke „Jungschar-Hub“ in der Anzeigeschrift und darunter oder daneben `TestdatenHinweis`. `Angemeldet` fällt aus der Kopfleiste weg.
- Rechts sitzt ein Icon-Knopf `hilfe` mit `aria-label="Hilfe & Schutz"` → `/hilfe`, 44 × 44 px.
- Höhe, Sticky und Safe-Area bleiben wie heute.
- Wer eingeloggt ist, sieht man in P2 im Menü im Block Konto & Hilfe, über den `RollenSchalter`.

## 6. Nicht in P2

- PC-Seitenleiste: Sie wird nicht umgebaut, Aktionen und Minis stehen dort weiter einzeln. Der Umbau kommt mit P3.
- Profilmenü, Footer, Konto & Sicherheit (P4), Glocke (P5).
- Minis-Datenmodell nach Dienstwochen (E5), eigenes Paket.

## 7. Tests

- **`lib/navigation.spec.ts`:**
  - Je Rolle genau 4 Hauptpunkte mit richtigem erstem Punkt.
  - Aktiv-Zustände nach §2.
  - `menueNavigation` liefert für jedes Testkonto genau die erwarteten Kategorien und Einträge: Eltern, Jugend, Mitglied, GL, GL mit Elternkonto (Katrin), nur Minis (Markus), GL + Minis (Sarah), Verantwortliche/Admin.
  - Negativfälle (Audit R4, Sichtbarkeit statt Erreichbarkeit): kein Organisation-Block ohne Leitung, kein Minis-Plan ohne `darfMinisFuehren`, keine Verwaltung ohne `istVerwaltung`, keine Gruppe, Planen oder Aktionen bei `nurMinis`.
- **Unit-Tests** für die herausgezogenen Funktionen (`leitungsBereiche`, `naechsterDienst`), mit Stichtagen, die vom echten Datum unabhängig sind.
- **Komponententest** der Aktivitäten-Seite: Leitungs-Links nur nach Recht, Leer-Sätze.
- **E2E:** Die bestehenden Dateien werden an die neue Navigation angepasst (u. a. `rahmen`, `bereiche`, `doppelrolle`, `konten`, `startseite`). Dazu kommt ein neuer Weg bei 390 px: Aktivitäten → Aktionen bzw. Minis, Menü → Entdecken bzw. Organisation. Lokal laufen nur die betroffenen Dateien, den vollen Lauf macht die CI.
- **Sichtprüfung:** in Brave bei 1280 px, mit Playwright bei 390 px, jeweils vorher und nachher.
