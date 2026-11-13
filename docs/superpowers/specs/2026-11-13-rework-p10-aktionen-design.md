# Rework 2.0, P10: Aktivitäten und Aktionen

**Stand:** 13. November 2026 · **Grundlage:** Brief §9; Gesamt-Review [fable-review.md](../../design-rework-2.0/fable-review.md) Paket P10. Spezifikation und Plan stehen in dieser einen Datei (kleines Paket).

## 1. Entscheidungen des Projektinitiators (13.11.2026)

| Nr. | Frage | Entscheidung |
|---|---|---|
| E-P10-1 | Welche Angaben stehen in den Personendetails einer Aktion? | **Schlank, ohne Allergien:** voller Name, Gruppe, Platz (angemeldet oder Warteliste), Ernährungsform. Allergien bleiben ausschließlich in der Küchenübersicht hinter „Namen für die Küche zeigen“, damit der protokollierte Weg nicht umgangen wird. **Nachtrag 13.11.:** dazu die Marke „Allergie hinterlegt“ ohne Details (nur mit heute gültiger Einwilligung), der Link heißt „Notfallkarte und Kontakte im Stammblatt“. |
| E-P10-2 | Ist die Notfallkarte von dort erreichbar? | **Nur als Link ins Stammblatt**, und nur für Leitungen, die das Stammblatt dieses Kindes ohnehin sehen dürfen. Die Notfallkarte öffnet man dort wie bisher (bestehender Protokolleintrag). Keine neue Zugriffsregel. |

## 2. Was sich ändert

1. **`AktionsBild.svelte`:** ein Baustein für das Titelbild einer Aktion. Auf Karten 3:2, im Detail 16:9 (ab 760 px als Band 3:1, sonst wäre das Bild am PC höher als das Fenster), klein (96 px) in der Kopfkarte der Leitung. Reine Dekoration, lädt träge außer im Detail.
2. **Aktionskarten (`/aktionen`):** Bild oben bis an den Kartenrand, darunter Status und Zeitraum, Titel, Kurztext, Fortschritt, Fußzeile.
3. **Aktionsdetail (`/aktionen/[id]`):** Der Anmeldeblock hat die Überschrift „Anmeldung“. Am Handy steht oben unter dem Bild der Sprungknopf „Zur Anmeldung“ (ab 960 px ausgeblendet, dort klebt der Block rechts). Die Statusmarke im Block ist so breit wie ihr Text.
4. **Leitungsansicht (`/leitung/aktionen`):**
   - Kopfkarte mit kleinem Titelbild, Titel, Zeitraum, Anmeldeschluss, Status, Fortschritt und Link „Seite für Familien ansehen“.
   - Anmeldeliste als anklickbare Zeilen (44 px): Platz als Icon mit Farbe (Text für Screenreader), Vorname (bei Doppelten mit Initial), Gruppe. Die laufende Nummer entfällt, die Anzahl steht in der Überschrift.
   - Suche ab 15 Anmeldungen, sucht in Name und Gruppe, meldet die Trefferzahl an Screenreader, Leertreffer mit Satz.
   - **Personendetails** (`leitung/PersonenDetails.svelte`): ab 960 px ein modales Panel am rechten Rand, darunter ein `BottomSheet`. Inhalt nach E-P10-1 und E-P10-2. Schließen über Knopf, Esc oder Hintergrund; der Fokus kehrt auf die Zeile zurück. Beim Wechsel der Aktion gehen Details und Suche zu.
   - Die Küchenübersicht bleibt unverändert, samt „Namen für die Küche zeigen“ und Protokolleintrag.
5. **Daten (`lib/demo/anmeldungen.ts`):** jede Anmeldung hat einen Nachnamen (bekannte Kinder ihren, die anderen einen erfundenen, der in den Gruppendaten nicht vorkommt), `kindId` nur bei Kindern aus den Gruppendaten, `status` (`angemeldet`, über die Plätze hinaus `warteliste`).

## 3. Was gleich bleibt

- Anmeldung, Status- und Kapazitätslogik, Rollenverhalten (W5: die echte Anmeldung kommt erst nach der DSFA, der Hinweis bleibt).
- Wer die Leitungsansicht sieht (Jungschar-Leitung, nicht „nur Minis“).
- In der Liste steht nie mehr vom Nachnamen als der Anfangsbuchstabe.
- `/aktivitaeten` bleibt, wie sie ist (zwei getrennte Zugänge, Brief §9.1).

## 4. Tests

- `anmeldungen.spec.ts`: Nachname und Platz überall, `kindId` nur mit passendem Kind, erfundene Nachnamen ohne Überschneidung.
- `routes/leitung/aktionen/aktionen.svelte.spec.ts`: Zeilen ohne Nachnamen, Suche, Personendetails ohne Allergien, Stammblatt-Link nur mit Recht, Fokus-Rückgabe.
- `leitung.e2e.ts`: Personendetails öffnen und schließen (Handy und PC).

## 5. Vorgemerkt

- Die Warteliste kommt in den Testdaten nicht vor (keine Aktion ist überbucht); Darstellung mit Uhr-Icon ist vorbereitet.
- Bei bekannten Kindern zeigen die Personendetails die Ernährungsform nur, solange die Einwilligung in Gesundheitsdaten heute gilt (Stand der Gruppendaten), sonst „Keine Angabe“ (Hinweis aus dem automatischen Review von PR #108). Die Küchenübersicht rechnet weiter mit dem Stand zum festen Stichtag der Testdaten; im Backend beide aus dem aktuellen Stand ableiten.
- Datenschutz-Prüfliste K9.
