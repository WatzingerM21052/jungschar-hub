# Verlauf: UX-Überarbeitung (PR #51–#58)

Ausgelagert aus `docs/STAND.md` §0 am 30. Oktober 2026, inhaltlich unverändert.

- **Spezifikation:** [2026-10-14-ux-ueberarbeitung-design.md](../superpowers/specs/2026-10-14-ux-ueberarbeitung-design.md)
- **Plan mit allen Paketen:** [2026-10-16-ux-ueberarbeitung.md](../superpowers/plans/2026-10-16-ux-ueberarbeitung.md)

**Was die UX-Überarbeitung gebracht hat (Kurzfassung):**
- **Rahmen:**
  - Die Leisten sitzen bündig am Rand. Die Kopfleiste ist dunkel und zeigt die angemeldete Person mit Kreis-Initial.
  - Der Kontowechsel hat drei Rollen: Elternteil (Familie Berger), Jugendliche*r (Sophie, 15) und Leiter*in (Katrin).
- **Navigation:** für alle gleich. Die Leitung hat an erster Stelle **einen** Punkt „Leitungsraum“ statt einer eigenen Leiste (Wunsch vom 16. Oktober 2026).
- **Leitungsraum:**
  - Die Startseite zeigt „Bitte erledigen“, Bereichskarten mit Stand und Schnellwegen sowie die nächsten 7 Tage. Es gibt keine zweite Leiste.
  - **Gruppe:** Anwesenheit (sofort gespeichert), Kinder mit Kind-Detail (voller Name nur dort, Notfallkarte, Abzeichen entfernen) und Abzeichen vergeben.
  - **Planen:** Termine (Absage zurücknehmen, eigene löschen) und Infos (zurückziehen).
  - Minis und Aktionen wie bisher.
- **Kontenmodell:**
  - Lena (Füchse) und Jonas (Füchse + Minis) haben je eine Farbe. Die Kinder-Leiste filtert Startseite und Kalender.
  - Sophie (15) sieht nur Eigenes.
  - Gleiche Vornamen bekommen den Nachnamen-Initial („Anna B.“, „Anna K.“).
- **Startseite:**
  - „Als Nächstes“ (eine große Karte), „Bitte erledigen“ (nur Pflichten) und „Freiwillig“ (leiser).
  - Infos und Abenteuer-Pass stehen unter „Mehr“, am PC in der Seitengruppe „Familie“.
- **Rückgängig statt Rückfrage:**
  - Was nur einen selbst betrifft, passiert sofort, mit „Rückgängig“ in der Meldung.
  - Rückfragen gibt es nur noch, wenn andere betroffen sind: Info schicken oder zurückziehen, Termin anlegen, absagen, Absage zurücknehmen oder löschen, Tausch bestätigen oder ablehnen, Abzeichen vergeben oder entfernen, Galerie auf „Öffentlich“.
- **Knopf-Sprache:** `Knopf.svelte` (haupt/neben/leise/gefahr) und `MehrMenue.svelte` („⋯“ für seltene Aktionen).
  - Höchstens eine Hauptaktion pro Bereich.
  - Bereich heißt hier Seite bzw. Unter-Tab, nicht die einzelne Karte.

**Design-Entwürfe** (nur lokal, in `.gitignore`): `.superpowers/brainstorm/29890-1791987239/content/` (navigation, startseite, konten, rueckgaengig).
- Zum Ansehen per `python -m http.server` ausliefern, `file://` geht in Brave nicht.
