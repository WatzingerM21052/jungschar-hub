# Rework 2.0, P12c: Verwaltung – Leitung mit Suche, Anfragen mit Filterleiste

**Stand:** 13. November 2026 · **Grundlage:** Brief §14.1–§14.4, Maßnahmenplan `design-rework-2.0/fable-review.md` §5 (P12c), Entscheidungen des Projektinitiators vom 13.11.2026. Sichtung vorher: „Gruppen“ (kompakte Liste mit „ohne Leitung“/„Auflösung beantragt“, „Nicht zugeordnet“ darunter) und „Papierkorb“ (Frist „noch n Tage“, Wiederherstellen nur Admin, Leerzustand) entsprechen dem Brief schon und bleiben unverändert. Protokoll ist nicht Teil von P12c.

## 1. Leitung (`lib/components/verwaltung/LeitungVerwalten.svelte`)

- **E-P12c-1:** Suchfeld (immer sichtbar, Name und Gruppenname, ohne Groß-/Kleinschreibung) plus **Filter-Chips** „Alle · GL · Verantwortliche · Minis · Admin“ mit Zahl, als Umschalter (eine Auswahl). Minis = Minis-Verantwortliche (Stufe oder Zusatzrolle). Leertreffer mit Satz.
- **Kompaktere Zeilen:** Name, Rolle und Gruppen-Chips in einer Zeile (am Handy darf umbrechen), „⋯“ rechts. Alle bestehenden Menüs, Dialoge und Regeln (Ursprungs-Admin, Rechte einschränken, Einteilungen usw.) bleiben unverändert.
- Live-Region für die Trefferzahl wie bei der Anmeldeliste (P10).

## 2. Anfragen (`lib/components/verwaltung/AnfragenBearbeiten.svelte`, `HinweiseVerwaltung.svelte`, `UebergabeVerwalten.svelte` u. a.)

- **E-P12c-2:** Filterleiste mit **immer allen** Einträgen und Zahl: „Alle (n) · Löschanfragen (n) · Gruppenauflösungen (n) · Admin-Übergaben (n) · Massen-Löschungen (n) · Hinweise (n)“. Leere Filter bleiben wählbar und zeigen einen kurzen Leerzustand („Keine Löschanfragen.“).
- **E-P12c-3:** **Hinweise** sind ein eigener, deutlich abgesetzter Filter. Unter „Alle“ stehen sie wie bisher getrennt unten mit dem Satz „Nur Hinweise, es wird nichts automatisch gelöscht.“ Die Zahl „Anfragen (n)“ im Reiter zählt Hinweise weiter nicht mit.
- Die Filterleiste nutzt die bestehende Umschalter-Komponente (scrollt am Handy waagrecht, Review B1), Wahl per Hash merkbar ist nicht nötig.
- Dringend/überfällig bleibt wie heute markiert (Marke „seit über 2 Wochen offen“, Frist rot).
- Wer welche Art sieht, bleibt wie heute (Admin-Übergaben, Massen-Löschungen nur, wo bisher sichtbar). Eine Art, die eine Person grundsätzlich nicht sehen darf, erscheint für sie auch nicht als Filter.

## 3. Tests

- Komponenten-Specs für Suche/Filter in der Leitung (Treffer, Rollen-Zahlen, Leertreffer) und für die Filterleiste der Anfragen (Zahlen, Leerzustand, Hinweise getrennt, Rechte).
- Bestehende Specs und `verwaltung.e2e.ts`/`uebergabe.e2e.ts`/`protokoll.e2e.ts` anpassen, wo sich Struktur ändert.

## 4. Regeln

Deutsch, 44-px-Ziele, kein `transform` bei Hover/Active, Status nie nur über Farbe, Icons aus `lib/icons.ts`, Testdaten relativ zum Stichtag, 390 px ohne seitliches Scrollen.
