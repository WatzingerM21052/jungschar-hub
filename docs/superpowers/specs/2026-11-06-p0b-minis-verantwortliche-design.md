# P0b – Zusatzrolle „Minis-Verantwortliche“

**Stand:** 6. November 2026 · **Grundlage:** Rework-Audit §9 E2, Brainstorming vom 6.11. (5 Fragen, alle mit der Empfehlung beantwortet)

## 1. Entscheidungen

1. **Eigenständig möglich.** Man kann Minis-Verantwortliche*r sein, ohne sonst zur Jungschar-Leitung zu gehören. Solche Personen sehen im Leitungsraum nur den Minis-Plan. Gruppen, Kinderdaten, Planen und Verwaltung sehen sie nicht.
2. **Kombinierbar.** GL, Verantwortliche und Admin können die Rolle zusätzlich haben.
3. **Vergeben und entziehen** dürfen Verantwortliche und Admin (`darfVerwalten`). Beides wird protokolliert.
4. **Wer den Plan führt:** Einteilen, Tausch bestätigen und Übernahme ablehnen dürfen nur Minis-Verantwortliche sowie Verantwortliche und Admin (als Rückfall, damit der Plan nie verwaist). Eine normale GL sieht den Leitungsteil der Minis nicht mehr.
5. **Kennzeichnung:** Die Marke „Minis“ in Minis-Ocker steht neben der Stufe, z. B. „GL · Minis“. Wer nur die Minis betreut, heißt „Minis-Verantwortliche*r“ und nie GL.
6. **Testkonten:**
   - neu: Markus, nur Minis-Verantwortlicher
   - Sarah (GL Wichtel) bekommt die Zusatzrolle

## 2. Modell

- `Stufe` bekommt den Wert `'minis'` für reine Minis-Verantwortliche.
- `Person.minis?: boolean` ist die Zusatzrolle für `gl`, `verantwortlich` und `admin`.
- In `lib/verwaltung/rechte.ts`:
  - `istMinisVerantwortlich(p)` = `p.stufe === 'minis' || !!p.minis`
  - `darfMinisFuehren(p)` = `istVerwaltung(p) || istMinisVerantwortlich(p)`
  - `hatGlRecht(p, …)` ist für `stufe === 'minis'` immer `false`. Damit sperrt `glRechtFehlt` jede GL-Aktion für reine Minis-Personen.
- Stufenwechsel wie „GL ernennen“, „Admin ernennen“ oder Einteilungen bleiben auf ihre bisherigen Stufen beschränkt. Eine Person mit der Stufe `minis` kann nicht eingeteilt oder eingeschränkt werden.

## 3. Aktionen

- `minisAktionen.svelte.ts`: Die drei Leitungsaktionen verlangen `demo.rolle === 'leitung'` **und** `darfMinisFuehren(ich)`.
- `verwaltungAktionen.svelte.ts`:
  - `minisVergeben(personId)` und `minisEntziehen(personId)` nur mit `darfVerwalten`. Sie gelten nur für die Stufen `gl`, `verantwortlich` und `admin`.
  - Protokoll: `minis-vergeben` bzw. `minis-entzogen`.
  - Eine reine Minis-Person legt man über die bestehende Personenanlage mit Stufe `minis` an und entfernt sie über das bestehende Entfernen.

## 4. Oberfläche

- **Leitungsraum:**
  - Die Karte „Minis“ erscheint nur, wenn `darfMinisFuehren` gilt.
  - Eine reine Minis-Person sieht nur diese Karte, dazu Kalender und Aktionen wie bisher.
- **`/leitung/minis`:** Ohne `darfMinisFuehren` erscheint „Kein Zugriff“, wie bei der Verwaltung.
- **Verwaltung → Leitung:**
  - Die Marke „Minis“ steht bei der Person.
  - Im Menü der Person gibt es „Minis-Verantwortung geben“ bzw. „… entziehen“.
- **Login:** neue Kachel für Markus.
- **Außerhalb des Leitungsraums** (`istJungscharLeitung`):
  - Reine Minis-Personen stellen keine Galerie-Sichtbarkeit ein, das gilt in der Aktion und in der Oberfläche.
  - Sie sehen keinen Link zur Anmeldeliste.
  - Fundstücke austragen dürfen sie bewusst weiter, denn dabei geht es nicht um Kinderdaten.

## 5. Tests

- **Unit:**
  - Rechte-Funktionen
  - `hatGlRecht` mit Stufe `minis`
  - Minis-Leitungsaktionen: Katrin (GL ohne Rolle) wird abgewiesen, Sarah, Markus und Theresa dürfen
  - Markus bei GL-Aktionen (z. B. `terminAnlegen`) abgewiesen
  - Vergeben/Entziehen: Verwaltung darf, GL nicht, Protokolleintrag
- **E2E:**
  - Die bestehenden Tausch-Tests wechseln von Katrin auf Sarah.
  - Katrin bekommt „Kein Zugriff“ auf `/leitung/minis`.
  - Markus sieht im Leitungsraum nur den Minis-Plan.

## 6. Nicht Teil von P0b

- Das Dienstwochen-Modell (E5)
- Kind-IDs statt Vornamen
