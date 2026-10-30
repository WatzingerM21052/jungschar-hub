# Verlauf: Leitungsbereich #37 (PR #43–#47)

Ausgelagert aus `docs/STAND.md` §5.1 am 30. Oktober 2026, inhaltlich unverändert. Der Leitungsbereich wurde danach mit der UX-Überarbeitung zum „Leitungsraum“ umgebaut ([ux-ueberarbeitung.md](ux-ueberarbeitung.md)); die Liste ist Geschichte.

## Leitungsbereich: Verwaltungszentrum für Gruppenleiter*innen (#37), **fertig** (mit der UX-Überarbeitung zum Leitungsraum umgebaut, siehe §0; die Liste unten ist Geschichte)

**Erledigt:**
- PR #43: Punkt 1 (Rollenwechsel), Punkt 2 (Navigation), Punkt 3 (Übersicht), Punkt 6 (Dienstplan und Tausch)
- PR #46: Punkt 4 (Gruppen, Anwesenheit, Notfallkarte) und Punkt 8 (Abzeichen)
- PR #47: Punkt 5 (Termine planen) und Punkt 9 (Info an die Gruppe)
- Danach: Punkt 7 (Anmeldungen und Küchenübersicht). Damit ist #37 komplett.

**Mögliche Erweiterungen später:**
- Warteliste
- Anmeldung durch Familien (Phase 2)
- PDF-Export
- Mehrere eigene Gruppen pro Leiter*in im Test zeigen

**Bausteine für Formulare:**
- `Feld.svelte`: Beschriftung, Hilfe und Fehler mit `aria-describedby` und `aria-invalid`.
- `lib/eingaben.ts`: Prüfregeln. Dieselben Regeln prüft später auch das Backend.
- Neue Seiten jeweils in `leitungNavigation` eintragen. Sie dürfen erst dort stehen, wenn die Seite existiert, sonst bricht das Prerendering.

Ziel: Alles, was Leiter*innen organisieren, an einem Ort, professionell und übersichtlich. Der Umbau soll so laufen:

1. **Rollenwechsel für die Demo:** Schalter „Ansicht: Familie / Leitung“ in der Seitenleiste bzw. unter Mehr, gespeichert im Demo-Zustand.
2. **Navigation bleibt fest:**
   - PC: neue Seitenleisten-Gruppe „Leitung“ (Übersicht, Gruppen, Termine planen, Dienstplan, Anmeldungen, Abzeichen).
   - Handy: Einstieg über „Mehr → Leitungsbereich“ und auf der Startseite. Dort gibt es Unter-Tabs, keine neuen Menüpunkte pro Termin.
3. **`/leitung` Übersicht:** Kennzahlen (Termine der Woche, offene Mini-Dienste, Tauschanfragen, Anmeldungen) und eine Aufgabenliste („3 Tausche warten auf Bestätigung“, „Abzeichen nach Gruppenstunde vergeben“, „Fundstück übergeben“).
4. **`/leitung/gruppen`:**
   - Teilnehmerliste mit Vornamen.
   - Anwesenheit pro Gruppenstunde abhaken.
   - Notfallkarte (Notfallkontakt, Allergien) nur für die eigene Gruppe, erfundene Daten, mit Hinweis auf Phase 2.
5. **`/leitung/termine`:** Formular „Neuer Termin“ (Titel, Datum, Zeit, Gruppe, Ort, Hinweis, Prüfung der Eingaben). Speichern mit Bestätigung, Ergebnis in `demo.termine` → erscheint im Kalender.
6. **`/leitung/minis`:**
   - Dienstplan bearbeiten (Mini einem Dienst zuweisen).
   - **Tausch bestätigen** über `tauschBestaetigen()`, das in `zustand.svelte.ts` schon vorbereitet ist.
   - Freie Dienste hervorheben.
7. **`/leitung/aktionen`:**
   - Anmeldeliste je Aktion (erfundene Kinder).
   - Küchenübersicht zusammengefasst nach den 14 LMIV-Allergenen.
   - Export als PDF (deaktiviert, Phase 2).
8. **`/leitung/abzeichen`:** Abzeichen an mehrere Kinder einer Gruppe vergeben, mit Bestätigung.
9. **„Info an die Gruppe“:** Nachricht an alle Eltern einer Gruppe, sichtbar für mindestens zwei Leiter*innen, **keine 1:1-Nachrichten an Kinder** (Konzept Kap. 7.1).
10. **Tests:**
    - E2E für jeden Ablauf, inklusive „Abbrechen ändert nichts“.
    - Unit-Tests für die Zustandslogik (`tauschBestaetigen` usw.).

