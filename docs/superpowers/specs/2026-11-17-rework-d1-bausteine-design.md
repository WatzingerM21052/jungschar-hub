# D1 Bausteine – Spezifikation

**Stand:** 17. November 2026 · **Grundlage:** [Designbild](../../design-rework-2.0/designbild.md) §2, §3, §5 (freigegeben 17.11.) · **Entwurfsfläche:** <https://claude.ai/artifact/KSZ6JzshkSYPAZTRBd3vzW> (Flächen „Grundlagen“, „Dialoge und Zustände“, „Minis für Familien“)

D1 baut die gemeinsamen Bausteine, die D3 bis D6 brauchen. **Keine Seite wird in D1 umgebaut.** Sichtbar ändern sich nur der Leerzustand, der Bestätigungsdialog und der Hinweis, weil sie schon überall stehen. Alles andere ist auf einer nicht verlinkten Musterseite zu sehen.

Keine offenen Fragen: Das Designbild ist freigegeben, der Projektinitiator lässt Pakete ohne Rückfragen bis zum Merge laufen.

## 1. Abstände

- Es kommt genau ein neuer Token dazu: `--abstand-karten: 24px` (zwischen Karten). 8, 16 und 32 gibt es schon als `--abstand-2`, `--abstand-4`, `--abstand-6`.
- `--abstand-5` (22 px) bleibt unverändert. Ein globales Umstellen würde jede Komponente auf einmal verschieben.
- Dazu kommen Klassen in der globalen CSS: `.stapel-zeile` (gap 8), `.stapel-karte` (gap 16), `.stapel-karten` (gap 24), `.stapel-abschnitte` (gap 32). Alle stehen als Flex-Spalte. D3 bis D6 nutzen sie, D1 setzt sie nirgends ein.

## 2. Neue Komponenten (`lib/components/`)

### 2.1 `Buehne.svelte`

Das eine, das auf einer Seite jetzt zählt (Designbild §2 „Ebenen“, §3).

- Fläche `--akzent-hell` (Petrol 100), Radius `--radius-gross`, Innenabstand 16 px am Handy und 24 px am PC (ab 960 px).
- Props:
  - `ueber?: string`: Überzeile, Sans 12 fett, gesperrt, Farbe `--akzent-dunkel`
  - `titel: string`: Serif, 26 px am Handy und 30 px am PC
  - `text?: string`: 15 px, Farbe `--akzent-dunkel`
  - `bild?: string`: Pfad einer Vignette über `asset()`
  - `bildGroesse?: 'normal' | 'klein'`
  - `ueberschrift?: 'h2' | 'h3'`, Standard `h2`
  - Snippets `children` (Zeilen unter dem Kopf) und `aktionen` (Knopfzeile unten)
- Aufbau: Kopfzeile mit dem Text links und der Vignette rechts. Die Vignette misst 96 px am Handy und 128 px am PC (`klein`: 64 px), mit `object-fit: contain`, also nie gestreckt, und `alt=""`. Bis D2 nimmt `bild` die heutigen Bilder aus `lib/bilder.ts`.
- Der Titel ist eine echte Überschrift in der gewählten Stufe, nie `h1`, denn die Seite hat ihren `SeitenKopf`.
- **Kein `role="status"`**, keine Live-Region. Element ist `<section>` mit `aria-labelledby` auf den Titel.
- Kein Schatten, kein `transform`.

### 2.2 `Datumsmarke.svelte`

Kleines Feld, 48 × 52 px, Radius 12 px (Designbild §2).

- Props:
  - `datum: string` (ISO, `YYYY-MM-DD`) **oder** `von` und `bis` für einen Zeitraum
  - `ton?: 'neutral' | Liturgiefarbe`, Standard `neutral`
- Inhalt bei einem Tag: oben der Wochentag kurz („So.“, 12 px fett), darunter der Tag (Serif 20 px).
- Inhalt bei einem Zeitraum: oben der Monat kurz („Dez.“), darunter „13–19“ (12 px fett). Liegt der Zeitraum über einem Monatswechsel, steht „30.11.–6.12.“ klein in zwei Zeilen. Wie das genau aussieht, entscheidet der Umsetzer; es muss in 48 px Breite passen und lesbar bleiben.
- Daneben steht immer ein Text für Vorlesen: `<span class="sr-only">Sonntag, 22. November</span>`. Der sichtbare Inhalt ist `aria-hidden`.
- **Farben:**
  - `neutral` zeigt `--zweit-flaeche` mit `--zweit-text`.
  - Liturgische Töne nutzen helle Flächen. Dafür kommen neue Tokens `--liturgie-violett-hell`, `--liturgie-gruen-hell`, `--liturgie-rot-hell` dazu, jeweils mit dunkler Schrift. Weiß nutzt das vorhandene `--liturgie-weiss-hell` mit `--liturgie-weiss-text`.
  - Jede Paarung braucht mindestens 4,5:1. Die gemessenen Werte stehen als Kommentar in `tokens.css`, wie bei den übrigen Farben.
  - Die Zuordnung Zeit → Farbe kommt aus `lib/minis/kirchenjahr.ts` (`farbeDerZeit` o. ä.). Neue Hex-Werte gibt es nur für die hellen Flächen.
  - Die Marke zeigt die Zeit nie nur über die Farbe. Der Name der Zeit steht beim Aufrufer als Text daneben, wie auf der Entwurfsfläche.
- Datumsformat über die vorhandenen Helfer (deutsch, „Jän.“ für Jänner wie im übrigen Projekt). Zeitzone wie überall: lokale Daten als Zeichenkette, keine UTC-Verschiebung.

### 2.3 `Namensmarke.svelte`

Kreis mit Anfangsbuchstaben plus Vorname. Er ersetzt Namenslisten mit Beistrichen, wo Platz ist.

- `KindMarke.svelte` wird **verallgemeinert, nicht verdoppelt**: Den Kreis übernimmt ein gemeinsamer Teil. `KindMarke` bleibt mit seiner Schnittstelle bestehen, damit die Aufrufer unverändert bleiben, und nutzt intern denselben Kreis, oder `Namensmarke` nutzt `KindMarke`. Der Umsetzer wählt den kleineren Eingriff.
- Props für `Namensmarke`:
  - `vorname: string`
  - `farbe?: string`, Standard ein ruhiger Ton aus der Palette
  - `groesse?: number`, Standard 28
  - `mitName?: boolean`, Standard `true`
  - `foto?: string`
- **`foto` wird in D1 nirgends gesetzt.** Das Prop ist vorbereitet für D5. Ob ein Foto erscheinen darf, prüft der Aufrufer mit der Einwilligung (Prüfliste F5), nicht die Marke. Ist `foto` gesetzt, zeigt der Kreis das Bild mit `alt=""` und `object-fit: cover`. Der Name steht ohnehin daneben.
- Ohne `mitName` braucht der Kreis einen zugänglichen Namen (`aria-label` bzw. Text für Vorlesen).
- Eine Gruppe von Marken (`NamensmarkenReihe` oder Snippet) ist nicht Teil von D1. Der Aufrufer reiht sie mit `flex-wrap`.

### 2.4 `Zeile.svelte`

Zeile in einer Karte, ab 44 px hoch (Designbild §2 „Ebenen“).

- Props:
  - `titel: string`
  - `text?: string`: Unterzeile, 13 px, `--text-leise`
  - `href?: string`: macht die Zeile zum `<a>` mit Pfeil rechts
  - `onclick?`: macht sie zum `<button>` mit Pfeil rechts
  - ohne beides ein `<div>` ohne Pfeil
  - Snippet `vorne` (Datumsmarke, Icon-Kachel, Namensmarke)
  - Snippet `hinten` (Status-Chip oder Knöpfe). Ist `hinten` gesetzt, entfällt der Pfeil, und die Zeile wird **nicht** als Ganzes klickbar, damit keine Knöpfe in Links stecken.
- Der Pfeil kommt aus `Icon` mit dem Lucide-Chevron aus `lib/icons.ts`. **Keine Textzeichen** wie → oder ›. `icons.spec.ts` verbietet sie in `.svelte`.
- Hover und Fokus ändern nur den Hintergrund (`--hintergrund`), kein `transform`. Fokusring wie überall.
- Radius 16 px, Innenabstand 8 px, Abstand zwischen `vorne`, Text und `hinten` 12 px.

## 3. Vorhandene Komponenten angleichen

### 3.1 `Leer.svelte` (Designbild §5.2)

- Statt des gestrichelten Kastens eine Karte: weiß, `1px solid var(--farbe-linie)`, Radius groß.
- Ab 480 px Breite steht die Grafik links und der Text rechts, darunter untereinander und mittig.
- Neues optionales Snippet `aktion`: höchstens ein Link oder Knopf.
- Der Titel wird Serif 22 px.
- **Die Bilder bleiben in D1 bei 120 × 90.** `leerBild()` liefert heute querformatige Bilder; sie quadratisch zu machen, würde sie strecken (Regel 5). Die quadratischen Vignetten (112 px) kommen mit D2.
- `role="status"` bleibt. Tests verlassen sich darauf.

### 3.2 `Bestaetigung.svelte` (Designbild §5.1)

- PC: Breite `min(480px, 100vw - 32px)`, mittig, Hauptknopf rechts, Abbrechen links daneben (wie heute).
- Handy (unter 600 px): Der Dialog steht als Blatt unten (`margin: auto auto 0`, Radius nur oben, `env(safe-area-inset-bottom)`), mit Griffleiste als Dekoration (ohne Wischgeste) und Knöpfen in voller Breite untereinander, Hauptknopf oben.
  - **Reihenfolge:** Die DOM-Reihenfolge bleibt Abbrechen → Bestätigen, damit bestehende Tests halten. Am Handy dreht `flex-direction: column-reverse` nur die Anzeige.
  - **Bewusste Abwägung:** Die Tab-Reihenfolge läuft am Handy damit von unten nach oben. Am Touch-Gerät ohne Tastatur zählt die Sichtfolge. Für Tastatur- und Screenreader-Nutzer ist „Abbrechen“ zuerst der sichere Standard. Das wird so dokumentiert.
- Langer Inhalt: Titel und Knöpfe bleiben stehen, nur `.text` scrollt (`max-height` am Dialog, `overflow: auto` in der Mitte).
- Animation am Handy: hochfahren ohne `transform` an Klickzielen, nur am Blatt; bei `prefers-reduced-motion` keine Bewegung (wie `BottomSheet`).
- **Nur `Bestaetigung.svelte`.** Die übrigen zwölf Dateien mit `<dialog>` werden auf ihren Seiten in D3 bis D6 angeglichen.

### 3.3 `InfoBox.svelte` (Designbild §5.3)

- Drei Töne mit Icon: `auskunft` (Petrol 50), `fehlt` (`--hinweis-flaeche` / `--hinweis-text`) und `dringend` (`--warnung-flaeche` / `--warnung`). Das passende Icon kommt aus `lib/icons.ts`.
- Bisherige Varianten bleiben erhalten oder werden auf diese drei abgebildet, ohne dass sich Aufrufer ändern müssen. Der Umsetzer prüft die heutigen Props und Aufrufer.
- Die Rückmeldung nach dem Speichern (dunkle Meldung unten) gibt es schon (`Meldungen.svelte`). Sie wird nur auf Farbe und Form geprüft: dunkles Petrol, gelbes Häkchen, Radius 16. Angepasst wird sie nur, wenn sie abweicht. Keine neue Live-Region.

## 4. Musterseite

- Neue Route `/muster`, nirgends verlinkt, mit `noindex`. Sie zeigt alle Bausteine in ihren Zuständen mit Fantasiedaten:
  - Bühne mit und ohne Bild, mit Zeilen und Knöpfen
  - Datumsmarken in allen Tönen, als Tag und als Zeitraum
  - Namensmarken
  - Zeilen als Link, als Knopf und mit Knöpfen hinten
  - Leerzustand mit und ohne Aktion
  - Hinweise in drei Tönen
  - Knopf, der den Bestätigungsdialog öffnet
  - Beispiel für die Abstandsklassen
- Die Seite dient der Sichtung bei 390 und 1440 px und als Nachschlagewerk für D3 bis D6.

## 5. Tests

- Komponententests (vitest browser, wie die übrigen `*.svelte.spec.ts`) für jede neue Komponente:
  - **Bühne:** Überschrift in der richtigen Stufe; kein `role="status"`; Bild mit `alt=""`.
  - **Datumsmarke:** Text für Vorlesen bei Tag und Zeitraum; Monatswechsel; Ton als Datenattribut.
  - **Namensmarke:** Anfangsbuchstabe; Name für Vorlesen ohne `mitName`; Foto nur bei gesetztem Prop.
  - **Zeile:** `<a>` mit `href`, `<button>` mit `onclick`, sonst `<div>`; kein Pfeil bei `hinten`.
- Bestehende Tests zu `Leer`, `Bestaetigung`, `InfoBox` und `KindMarke` laufen unverändert grün. Ändert sich eine Erwartung bewusst (z. B. Kartenrand), wird der Test angepasst und das im Bericht genannt.
- Ein Kontrasttest für die neuen hellen Liturgie-Flächen (Rechenfunktion wie in vorhandenen Kontrastprüfungen, falls es eine gibt; sonst kleiner Helfer im Test).
- E2E: `/muster` lädt bei 390 und 1440 px ohne Konsolenfehler und ohne seitliches Scrollen.
- Vor dem Push: Prettier und ESLint auf geänderte Dateien, `icons.spec.ts`. Nur betroffene Tests lokal (RAM), den Gesamtlauf macht die CI.

## 6. Nicht in D1

- Kein Seitenumbau (D3 bis D6).
- Keine neuen Vignetten (D2).
- Keine Fotos in Namensmarken (D5, Prüfliste F5).
- Keine Änderung an `--abstand-5` oder anderen bestehenden Tokens.
