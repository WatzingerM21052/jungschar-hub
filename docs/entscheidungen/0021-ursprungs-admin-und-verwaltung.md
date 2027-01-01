# 0021: Ursprungs-Admin und Verwaltung

Stand: 26.12.2026. Baut auf 0010 (Einladungen und Rollen), 0012 (Bestätigen) und 0014 (getrennte Räume) auf. Die Regel „Ein Admin kann weitere ernennen“ aus 0014 gilt damit nicht mehr.

## Anlass

Jeder Admin konnte jedem anderen die Rechte nehmen, sein Konto löschen oder mit einem Passwort-Link übernehmen.

## Entscheidung

- **Der erste Admin eines Raums ist Ursprungs-Admin.** Bei der Umstellung ist das der älteste.
- **An einen Ursprungs-Admin kommt niemand heran:** keine Rollen ändern, kein Passwort-Link, kein Löschen, auch nicht durch einen anderen Ursprungs-Admin.
- **Nur Ursprungs-Admins ernennen und entziehen Admins.** Admin wird nur, wer schon verantwortlich ist und einen Passkey oder zweiten Faktor hat. Wer die Rechte verliert, bleibt verantwortlich.
- **Weitergeben:** beide Namen eintippen und wählen, ob die Person zusätzlich Ursprungs-Admin wird oder einen ersetzt. Abgeben kann jede*r nur selbst, und einer bleibt immer.
- **Rollen und Gruppen** ändert der Admin. Verantwortliche ändern nur Gruppenleitung und Minis, und nur bei Personen, die schon mitleiten und selbst weder Admin noch verantwortlich sind.
- **Bei sich selbst** ändert ein Admin nur, welche Gruppen er leitet und ob er für die Minis verantwortlich ist (seit 29.12.2026). Sonst könnte ein Ursprungs-Admin nie eine Gruppe leiten.
- **Verantwortliche sehen in der Liste nur die Leitung,** ohne E-Mail-Adressen und verbundene Kinder. Alle Konten sieht der Admin.
- **Jede Änderung wird eigens bestätigt** (0012) und steht im Protokoll am Server. Die Rechte prüft die Datenbank im selben Schritt wie die Änderung, damit zwei gleichzeitige Anfragen nichts aushebeln.

## Folgen

- Ein Ursprungs-Admin bekommt keinen Passwort-Link. Er sollte mindestens zwei Passkeys haben oder die Rolle mit jemandem teilen.
- Die Admin-Übergabe durch zwei Verantwortliche (V27) fehlt am Server noch, weil die Hinweise per E-Mail dafür nötig sind.
- Das Protokoll folgte mit [0027](0027-protokoll.md), der Papierkorb mit [0034](0034-papierkorb.md), das Einschränken einzelner Rechte mit [0035](0035-rechte-einschraenken.md).
