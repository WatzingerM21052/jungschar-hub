# Rework 2.0, P12b: Planen – Termin-Menü und „Bearbeiten…“

**Stand:** 13. November 2026 · **Grundlage:** Maßnahmenplan `design-rework-2.0/fable-review.md` §5 (P12b, Befund B9), Entscheidungen des Projektinitiators vom 13.11.2026 (unten).

## 1. Ziel

In „Planen → Termine“ steht unter jedem kommenden Termin ein loser roter Link „Absagen“. Er wandert in ein **„⋯“-Menü in der Terminzeile**. Neu kommt **„Bearbeiten…“** dazu.

## 2. Entscheidungen (13.11.2026)

| Nr. | Frage | Entscheidung |
|---|---|---|
| E-P12b-1 | Was steht im „⋯“-Menü? | „Bearbeiten…“, „Absagen…“ bzw. „Absage zurücknehmen…“, bei in der App angelegten Terminen zusätzlich „Löschen…“ (Gefahr). |
| E-P12b-2 | Welche Termine lassen sich bearbeiten? | Alle Termine der eigenen bzw. sichtbaren Gruppen, **nicht** Aktionstermine (`aktionId`, die gehören zur Aktion). Recht „Planen“ nötig (`glRechtFehlt('planen')`). |
| E-P12b-3 | Was lässt sich ändern? | Wie beim Anlegen: Titel, Datum, Beginn, Ende, Ort, Hinweis. Die Gruppe bleibt fest. |
| E-P12b-4 | Meldung an die Familien? | Nur wenn sich **Datum, Beginn, Ende oder Ort** ändern: Glocke-Meldung an die Familien des Termins (`kennungenFuerTermin`), z. B. „Gruppenstunde Füchse: neu am Fr., 20. Nov., 16:30, Pfarrheim“. Titel- oder Hinweis-Änderungen lösen nichts aus. |
| E-P12b-5 | Vergangene Termine? | GL: nur Termine ab heute. **Verantwortliche und Admin** (`istVerwaltung`) dürfen auch vergangene Termine korrigieren (Fehler beheben); eingetragene Anwesenheit bleibt am Termin. |

## 3. Umsetzung

- `lib/components/TerminZeile.svelte`: optionales Snippet `aktionen`, rechts in der Zeile (Kalender und andere Aufrufer unverändert). Das Layout der Zeile bleibt am Handy und ab 640 px stimmig, kein seitliches Scrollen bei 390 px.
- `lib/components/leitung/TerminePlanen.svelte`: der lose Knopf „Absagen“ und das getrennte `MehrMenue` darunter entfallen; stattdessen ein `MehrMenue` (Bezeichnung „{Titel} am {Tag}“) im Snippet `aktionen`. Rückfragen wie bisher über `Bestaetigung`.
- **Bearbeiten-Dialog** (neue Komponente, z. B. `lib/components/leitung/TerminBearbeiten.svelte`): dieselben Felder und Prüfungen wie „Neuer Termin“ (`pruefeTermin`; für Verwaltung bei vergangenen Terminen ohne die Regel „Datum in der Vergangenheit“), vorbefüllt, Gruppe nur als Text. Speichern ohne zusätzliche Rückfrage, danach `melden('„{Titel}“ ist geändert.' + ggf. ' Die Familien werden benachrichtigt.')`. Fokus nach dem Schließen zurück auf den „⋯“-Knopf.
- `lib/demo/zustand.svelte.ts`: `terminAendern(id, eingabe, stichtag): boolean` mit allen Prüfungen aus §2 serverseitig gedacht (Recht, kein Aktionstermin, Gruppe sichtbar bzw. eigene, Vergangenheit nur Verwaltung, `pruefeTermin`). Meldung nach E-P12b-4 mit eindeutiger ID je Änderung.
- **Vergangene Termine für die Verwaltung:** unter „Kommende Termine“ ein zugeklapptes `<details>` „Vergangene Termine korrigieren“ (nur `istVerwaltung`), dort dieselben Zeilen mit „⋯“ → nur „Bearbeiten…“.

## 4. Tests

- Unit (`zustand.spec.ts`): `terminAendern` – ändert Felder, Gruppe bleibt; Aktionstermin abgelehnt; ohne Recht abgelehnt; GL vergangen abgelehnt, Verwaltung vergangen erlaubt; Meldung nur bei Datum/Zeit/Ort; Anwesenheit bleibt.
- Komponente: Menü-Einträge je Fall (normal, abgesagt, eigener Termin, Aktionstermin ohne „Bearbeiten…“), Dialog vorbefüllt, Fehleranzeige, Speichern.
- E2E: bestehende Tests mit „Absagen“ auf das Menü umstellen; ein Durchlauf Bearbeiten (Handy + PC).

## 5. Regeln

Deutsch, 44-px-Ziele, kein `transform` bei Hover/Active, Icons aus `lib/icons.ts`, Testdaten relativ zum Stichtag, „wird protokolliert“ nirgends.
