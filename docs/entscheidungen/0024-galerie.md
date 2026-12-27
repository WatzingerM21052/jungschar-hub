# 0024: Galerie für echte Konten, vorerst ohne Fotos

Stand: 27.12.2026. Baut auf 0010 (Rollen), 0015 (dieselbe App) und 0016 (Anmeldungen) auf.

## Entscheidung

- **Alben anlegen, ändern und löschen darf die Leitung der Jungschar** in einer starken Sitzung: Admin, Verantwortliche und Gruppenleitungen. Reine Minis-Verantwortliche nicht, wie in der Testversion.
- **Wer ein Album sieht, entscheidet der Server.** Die Leitung sieht alle. „Alle Familien der Jungschar“ sehen bestätigte Konten, also mit Rolle oder verbundenem Kind.
- **„Nur wer dabei war“ gilt für Familien, deren Kind bei der Aktion einen festen Platz hatte.** Die Warteliste zählt nicht. Darum braucht diese Stufe eine Aktion am Album.
- **„Öffentlich“ gibt es noch nicht.** Sonst wären Fotos, die später dazukommen, ohne neue Entscheidung im Internet. Die Stufe kommt mit den Fotos, samt Freigabe.
- **Noch keine Fotos.** Das steht so am Album, Platzhalterbilder gibt es nur in der Testversion. Ein Album ohne Fotos ist auch keine Neuigkeit. Das Titelbild kommt aus denselben Vorlagen wie bei Aktionen oder ist ein eigenes Bild ohne Personen ([0028](0028-eigene-bilder.md)).
- Löschen geht mit Rückgängig, nach 30 Tagen ist das Album ganz weg.

## Folgen

- Eigene Tabelle `alben` (Migration 0018).
- Wird die Aktion gelöscht, sieht ein Album „Nur wer dabei war“ nur noch die Leitung. Sie kann es dann für alle freigeben oder einer anderen Aktion zuordnen.
- Wer fix angemeldet war und doch nicht gekommen ist, sieht das Album trotzdem. Genauer weiß es der Server nicht.
