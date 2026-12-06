# Rework 2.0, P12a: Gruppe – Anwesenheit nach Brief §11.3

**Stand:** 13. November 2026 · **Grundlage:** Brief §11.1–§11.3, Maßnahmenplan `design-rework-2.0/fable-review.md` §5 (P12a). Sichtung vorher: Gruppenkopf (Name, Symbol, Alter, Leitung), Kinderliste, Abzeichen und Aufnehmen entsprechen dem Brief schon; P12a ändert darum nur die Anwesenheit.

## 1. Ziel

Die Anwesenheit (`lib/components/leitung/Anwesenheit.svelte`) bekommt oben klar sichtbar **„Alle auswählen“** und **„Alle abwählen“**, einen gut lesbaren Zähler und ab 12 Kindern eine Suche. Jede Änderung speichert weiter sofort, Rechte und Daten bleiben unverändert.

## 2. Aufbau

- Gruppenstunde wählen wie bisher (nur bei Gruppen, nicht bei Aktionen).
- **Kopfzeile:** links „Wer war da?“ (bzw. „Wer war bei {Aktion} da?“) mit dem Zähler „{n} von {m} da“, rechts bzw. darunter die Knöpfe „Alle auswählen“ und „Alle abwählen“. Ein Knopf ist deaktiviert, wenn er nichts ändern würde (alle schon da bzw. niemand da).
- **Suche ab 12 Kindern** (Feld „Kind suchen“, nach dem angezeigten Namen, ohne Groß-/Kleinschreibung). Bei aktiver Suche betreffen die Knöpfe nur die Treffer und heißen „Alle {k} Treffer auswählen“ bzw. „… abwählen“ (bei einem Treffer „1 Treffer auswählen“). Der Zähler bleibt bei der ganzen Gruppe. Ohne Treffer steht „Kein Kind passt zu „{suche}“.“
- **Rückmeldung:** beide Sammelaktionen melden das Ergebnis mit „Rückgängig“ (wie bisher „Alle da“), z. B. „Alle 9 Kinder für Fr., 13. Nov. eingetragen.“ bzw. „4 Kinder für … ausgetragen.“
- Einzelne Kinder bleiben Umschalter-Pillen; der Hinweis „Gespeichert. Jede Änderung wird sofort übernommen.“ bleibt unter der Liste. Der alte Knopf „Alle da“ entfällt.
- Ohne Recht „Anwesenheit“ (eingeschränkte GL) wie bisher nur lesen: keine Knöpfe, keine Suche nötig, Hinweis „nicht freigeschaltet“.

## 3. Daten

- `lib/demo/zustand.svelte.ts`: neu `alleAbwesend(terminId, kinder, stichtag)` als Gegenstück zu `alleAnwesend`, mit denselben Prüfungen (`demo.rolle`, `glRechtFehlt('anwesenheit')`, `leitungDarfAnwesenheit` je Kind) und einer Umkehr. Ändert es nichts, gibt es `null` zurück.
- Keine neuen Daten, keine neuen Rechte.

## 4. Tests

- Unit (`zustand.spec.ts`): `alleAbwesend` nimmt nur erlaubte Kinder heraus, lässt andere stehen, Umkehr stellt den alten Stand her, ohne Recht `null`.
- Komponente (`anwesenheit.svelte.spec.ts`, neu): Knöpfe oben, deaktiviert je nach Stand, Zähler, Suche erst ab 12 Kindern, Treffer-Beschriftung und nur Treffer betroffen, Leertreffer, Lesemodus ohne Knöpfe.
- E2E: bestehende Tests mit „Alle da“ auf „Alle auswählen“ umstellen.

## 5. Regeln

Deutsch, 44-px-Ziele, kein `transform` bei Hover/Active, Status nie nur über Farbe (Haken und Zähler), Icons aus `lib/icons.ts`, Testdaten relativ zum Stichtag.
