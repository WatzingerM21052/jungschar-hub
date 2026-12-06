# Rework 2.0, P6: Startseite (Familie, Jugend, Mitglied)

**Stand:** 10. November 2026 · **Grundlage:** Brief §4, §4.1, §6.1, §6.2, §7; Rework-Audit §9 (Phase 3, erste Seitengruppe); P5-Spezifikation (Glocke, `aufgabenJetzt`). Im Brainstorming vom 10.11. gab es 5 Fragen. Abweichungen von der Empfehlung stehen bei den Entscheidungen.

**Wer setzt um:** Die gestalterischen Teile (Landschaft, Bildwelt, visuelles Erlebnis der Seite) übernimmt Fable in einer eigenen Sitzung, siehe `docs/archiv/design-rework-2.0/fable-auftrag.md`. Diese Spezifikation legt den fachlichen Rahmen fest. Fable darf Gestaltung, Anordnung im Detail, Bewegung und Bildsprache frei verbessern, solange die Punkte in §1 und die Regeln in §7 gelten.

## 1. Entscheidungen

1. **Zwei Pakete:** P6 ist die Startseite für Familie, Jugend und Mitglied, P7 danach der Leitungsraum.
2. **Neuigkeiten** sind automatisch die neuesten passenden Inhalte aus drei Quellen: Infos der Leitung an die Gruppe (nur Eltern-Konten), neu ausgeschriebene Aktionen mit offener Anmeldung und neue Galerie-Alben, die das Konto sehen darf.
3. **Landschaft:** Ebenen jetzt bauen, dazu schon jetzt eine einfache Szene (eigenes SVG oder ein freies Online-Asset mit Lizenz und CREDITS-Eintrag), damit man sich die Seite vorstellen kann (Wunsch des Projektinitiators, zwischen den Optionen „Platz vorbereiten“ und „SVG jetzt“). Phase 4 ersetzt die Bilder.
4. **„Weitere Erlebnisse entdecken“** als 3–4 Karten je Rolle mit Icon und einer Zeile Live-Vorschau.
5. Der Block **„Freiwillig“** entfällt, offene Anmeldungen erscheinen als Neuigkeit.

## 2. Aufbau

Reihenfolge nach Brief §6.1, von oben nach unten:

1. **Begrüßung:** Datum, „Hallo, {Name}“, bei Eltern mit mehreren Kindern die bestehende Auswahl „Ansicht für“.
2. **Nächstes Erlebnis:** große Karte wie heute. Eltern sehen den nächsten Termin ihrer Kinder (mit Kindern bei Gruppenterminen, ohne bei Pfarrterminen). Jugendliche und Mitglieder sehen den nächsten eigenen Dienst bzw. Termin. Leerzustand „Gerade nichts geplant“.
3. **Aufgaben kompakt:** eine Zeile, z. B. „3 offen · 1 dringend“ (Einzahl/Mehrzahl, „dringend“ nur wenn > 0) mit Chevron und Icon. Ein Klick öffnet die sortierte Liste (dringende zuerst) aus `startAufgaben(heute, demo.kind)`: am PC als modaler Dialog, am Handy als Bottom Sheet. **Nie automatisch beim Laden öffnen.** Jede Zeile in der Liste führt wie heute zum Ziel und schließt den Dialog. Ohne Aufgaben steht dort ruhig „Alles erledigt“, ohne Klick.
4. **Neuigkeiten:** ein größerer Beitrag (der neueste) und ein kleinerer zweiter, darunter der Link „Alle Neuigkeiten“ zu `/neuigkeiten`. Gibt es nichts, entfällt der Abschnitt oder zeigt einen kurzen Leerzustand.
5. **Weitere Erlebnisse entdecken:**
   - Eltern: Aktivitäten, Galerie, Abenteuer-Pass, Spielesammlung.
   - Jugend und Mitglied: Minis (nur mit Minis-Bezug, sonst entfällt die Karte), Aktivitäten, Galerie, Spielesammlung.
   - Jede Karte hat Icon, Titel und eine Zeile Vorschau (z. B. „2 Aktionen mit offener Anmeldung“, „Neues Album: Erntedank“, „4 Abzeichen gesammelt“). Stil wie die Übersichten aus P3 (`UebersichtKarten`), Pfade und Rechte wie dort.

## 3. Neuigkeiten (`lib/neuigkeiten.ts`, reine Funktionen)

```ts
type NeuigkeitArt = 'info' | 'aktion' | 'album';
type Neuigkeit = { id: string; art: NeuigkeitArt; titel: string; unter: string; pfad: string; zeit: string /* ISO */ };
function neuigkeitenFuer(eingabe: { rolle; gruppen: string[]; infos; aktionen; alben; heute: string }): Neuigkeit[]; // neueste zuerst
```

- **Infos:** nur für Eltern-Konten (Jugendliche und Mitglieder haben keine Infos-Seite, wie in P5), Gruppen der eigenen Kinder, `zeit` = Sendezeit, Pfad zur Info.
- **Aktionen:** Aktionen mit offener Anmeldung (`anmeldeStatus(…) !== 'geschlossen'`). Sie brauchen dafür einen Zeitpunkt der Ausschreibung: neues Feld `ausgeschrieben` (ISO) in den Demodaten, relativ zum Stichtag (R6).
- **Alben:** Alben, die das Konto nach den bestehenden Sichtbarkeitsregeln sehen darf. Sie brauchen ein ISO-Datum: neues Feld `veroeffentlicht` (ISO), relativ zum Stichtag. Das bestehende Textfeld `datum` bleibt für die Anzeige.
- Nur Inhalte der letzten 30 Tage, wie bei der Glocke.
- Keine Gesundheitsdaten, keine Nachnamen, nur Links auf den Inhalt.
- **`/neuigkeiten`:** chronologische Liste derselben Funktion mit Art-Icon, Titel, Zeile darunter und Datum. Erreichbar über „Alle Neuigkeiten“; kein neuer Navigationspunkt.

## 4. Landschaft (`Landschaft.svelte`)

- Hinter dem Inhalt der Startseite, über die ganze Scrollhöhe: Himmel oben, Hügel, Wiese, Boden unten (Brief §4.1). Eine zusammenhängende Welt, keine Bildblöcke.
- Ebenen als austauschbare Bilder bzw. SVGs, damit Phase 4 nur die Grafiken tauscht (z. B. `static/landschaft/ebene-*.svg|webp`).
- Sanftes Parallax beim Scrollen über CSS (`transform` nur auf den Ebenen, nicht auf Klickzielen), mit `prefers-reduced-motion: reduce` statisch. Keine Scroll-Handler, die bei jedem Ereignis Layout auslösen; mobile Leistung beachten.
- Inhalte stehen auf Karten bzw. Flächen mit ausreichendem Kontrast (WCAG AA), auch an der hellsten Stelle der Landschaft. Die Kopfleiste bleibt wie sie ist.
- Nur auf der Startseite der Familien-, Jugend- und Mitgliedskonten, nicht im Leitungsraum (Brief §6.3).
- Bildrechte: eigene Grafik oder freie Lizenz (CC0, CC BY o. ä.) mit Eintrag in `docs/quellen/README.md`; keine Stockfotos, die eine eigene Gemeinschaft vortäuschen.

## 5. Gemeinsames Bottom Sheet

`BottomSheet.svelte` aus `ProfilMenue.svelte` und `Glocke.svelte` auslagern (dritter Einsatz: Aufgaben-Liste am Handy). Verhalten unverändert: modaler `<dialog>`, höchstens 85 dvh, Griff, Wischen ab 80 px, Hintergrund, Esc, sichere Zone, Animation nur ohne reduced motion. Die bestehenden Tests aus P4 und P5 bleiben grün.

## 6. Tests

- **Unit:** `neuigkeiten.spec.ts` je Rolle, Sichtbarkeit der Alben, 30-Tage-Grenze, für jeden Stichtag vom 13.10. bis 12.12.
- **Komponenten:** Aufgaben-Zeile (Texte Einzahl/Mehrzahl, „Alles erledigt“, öffnet nie von selbst, Esc und Fokus zurück, Eintrag schließt); `BottomSheet`; Entdecken-Karten je Rolle.
- **E2E:** Reihenfolge der Abschnitte je Rolle; Aufgaben-Dialog und -Sheet; „Alle Neuigkeiten“; 390 px ohne seitliches Scrollen; reduced motion ohne Parallax. Bestehende Startseiten-Tests (`startseite.e2e.ts`) anpassen, Freiwillig-Erwartungen entfallen.

## 7. Regeln (unverändert gültig)

- Deutsch, Begriffe aus `lib/wortschatz.ts`, „wird protokolliert“ nirgends.
- Klickziele mindestens 44 px, kein `transform` bei Hover/Active auf Klickzielen, Status nie nur über Farbe.
- Icons nur aus `lib/icons.ts` (Lucide), keine Emoji.
- Rechte und Sichtbarkeit über die bestehenden Funktionen; nichts erfinden, was der Demo-Zustand nicht hergibt.
- Testdaten relativ zum Stichtag (R6).
