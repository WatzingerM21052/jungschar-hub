# 0011 – Rechte am Server: Gruppen und Kinder

- **Status:** angenommen
- **Datum:** 2026-12-24
- **Entschieden von:** Projektleitung (Reihenfolge, Rollen und Regeln der Gruppenverwaltung), Umsetzung im Projekt
- **Bezug:** Entscheidungen [0005](0005-testraum-am-server.md), [0008](0008-zweiter-faktor.md) und [0010](0010-einladungen-und-rollen.md), [datenschutz.md](../datenschutz.md)

## Kontext

Der Testraum vertraut dem Gerät und kennt keine Rechte. Für eingeladene Konten muss der Server bei jeder Anfrage selbst entscheiden. Gruppen und Kinder kommen zuerst, weil fast alles andere daran hängt.

## Entscheidung

- **Eigene Tabellen neben dem Testraum.** Das Testkonto bleibt ganz im Testraum, eingeladene Konten arbeiten nur mit den neuen Tabellen. Nichts wird zwischen beiden abgeglichen.
- **Familien sehen ein Kind nur über eine feste Verknüpfung** (`kind_konten`), nie über Rolle, Gruppe, Name oder E-Mail. Ist das Mitglied volljährig und hat ein eigenes Konto, entscheidet es allein.
- **Leitung:** Gruppenleitungen sehen die aktiven Kinder ihrer Gruppen, Verantwortliche und Admin alle. Das gilt nur in einer starken Sitzung. Ohne Code oder Passkey bleibt einer Leitungsperson, was sie als Elternteil sieht.
- **Die Rechte stehen im SQL jeder Abfrage**, auch beim Schreiben (`apps/api/src/kindrechte.ts`). „Gibt es nicht“ und „darfst du nicht“ bekommen dieselbe Antwort.
- **Jede Aktion hat eine eigene Adresse** und nimmt nur die Felder an, die sie kennt. Ein ganzes Kind lässt sich nie überschreiben. Ein `stand` je Datensatz verhindert, dass eine alte Fassung eine neuere ersetzt.
- **Die Notfallkarte liegt getrennt und verschlüsselt** (AES-256-GCM, Schlüssel aus `PFEFFER`, an das Kind gebunden). Die Familie füllt sie aus, nur mit Einwilligung. Ein Widerruf löscht sie sofort. Jeder Blick der Leitung steht im Protokoll, auch der des Admins (Prüfliste V1).
- **Einladungen gelten für ein bestimmtes Kind.** Beim Gruppen-Code nennt die Familie den Namen, und die Leitung legt das Kind an oder wählt ausdrücklich eines aus ihrer Gruppe. Der Server ordnet nie über den Namen zu.
- **Nach dem Geburtsdatum fragen wir nur Mitglieder, die sich selbst anmelden.** Unter 14 lehnt der Server ab, ab 18 entscheidet das Mitglied allein. Eltern fragen wir nicht. Das Datum ist eine eigene Angabe: Die Leitung sieht es vor dem Bestätigen. Es überschreibt nie ein eingetragenes Datum und gilt nicht, wenn schon Eltern verbunden sind.

- **In der App bleiben beide Welten getrennt.** Echte Kinder stehen nur auf `/konto/gruppen` und `/konto/kinder`, kommen nie in den Demo-Speicher und werden nicht am Gerät gespeichert. Der Rest der App bleibt die gekennzeichnete Testversion, bis der jeweilige Bereich am Server ist.

## Folgen

- Geht `PFEFFER` verloren, gelten keine Passwörter mehr, und **auch die Notfallkarten sind unlesbar**. Vor echten Daten braucht es eine zweite, sichere Kopie außerhalb des Kontos und einen Weg, den Schlüssel zu tauschen (die Spalte `pfeffer` hält die Fassung fest).
- Die Rollen `eltern` und `jugend` je Gruppe geben keinen Zugriff auf Kinder.
- **Noch nicht am Server und darum gesperrt:** Einteilungen auf Zeit, Gruppenwechsel mit Annahme, Vorschläge der Leitung, Abholung, Erlaubnisse, Papier-Erklärungen, Fotos, Abzeichen, Löschen mit Papierkorb, einzeln entzogene Rechte und „nur Zustimmungen“ für Jugendliche.
- Ein Widerruf wirkt sofort, auch vor einem Lager. Die Regel „erst nach der Aktion“ (V5) kommt mit den Aktionen.
- Neue Adressen unter `/api/kinder` brauchen einen Eintrag in der Rechte-Tabelle von `apps/api/test/kinder.test.ts`, sonst schlägt der Test fehl.
