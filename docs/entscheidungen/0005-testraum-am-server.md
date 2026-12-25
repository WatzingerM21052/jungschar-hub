# 0005 – Testraum am Server vor der Kontoverwaltung

- **Status:** angenommen, Zutritt ergänzt durch [0007](0007-einloggen.md)
- **Datum:** 2026-12-23
- **Entschieden von:** Projektleitung (Umfang), Umsetzung im Projekt
- **Bezug:** Backend #38, Entscheidungen 0001 und 0004, [backend.md](../backend.md)

## Kontext

Die Testversion verliert jede Änderung beim Neuladen. Vor der Kontoverwaltung soll alles schon am Server gespeichert werden, auch das Bearbeiten, und zwar mit den vorhandenen erfundenen Testdaten. App und Quelltext sind öffentlich: Ein offener Schreibzugang käme nicht in Frage.

## Entscheidung

- Die API hat einen **Testraum**: eine Tabelle mit einem JSON-Datensatz je Eintrag (Termin, Spiel, Kind …) in Cloudflare D1 mit EU-Jurisdiktion.
- **Überholt durch [0013](0013-kein-test-code.md), seither nur mit Konto:** Lesen und Schreiben nur mit einem Test-Code, einem Wrangler-Secret mit mindestens 16 Zeichen. Er wird einmal je Gerät in den Einstellungen eingegeben und als `Authorization`-Kopfzeile geschickt, nie als Cookie.
- **Ohne Code ändert sich nichts:** Die öffentliche Testversion läuft ohne Server, Änderungen gelten bis zum Neuladen.
- `demo` bleibt der Zustand der App. Eine Schicht darunter (`apps/web/src/lib/testraum`) lädt beim Start, vergleicht nach jeder Änderung und schickt nur die Unterschiede.
- **Gleichzeitige Änderungen:** Jeder Datensatz hat einen Stand. Passt er nicht, bleibt die Fassung am Server stehen, das Gerät übernimmt sie und sagt es.
- **Nicht am Server:** Rolle und Anmeldung des Geräts, Fotos, Dateien und die große Testfamilie (10 000 Einträge).

## Grenzen (wichtig)

Der Testraum prüft Form und Größe, aber **keine fachlichen Regeln und keine Rechte**. Er vertraut dem Gerät und ist darum **nur für erfundene Daten zulässig**. Vor echten Daten ersetzen ihn Endpunkte je Bereich, die jede Regel selbst durchsetzen (Sicherheitspaket in backend.md).

## Folgen

- Mit der Kontoverwaltung ergibt sich der Raum aus dem Konto statt aus dem Code (`zutritt` in `apps/api/src/index.ts`). Die Testdaten gehören dann einem Test-Konto (umgesetzt mit [0007](0007-einloggen.md)). Der Code gilt nur noch in der Übergangszeit und zum Neusetzen des Passworts.
- App und API haben seit [0006](0006-app-und-api-gemeinsam.md) dieselbe Adresse, damit Sitzungs-Cookies möglich sind.
- Die Testdaten laufen im 8-Wochen-Kreis (`demoStichtag`). Springt der Kreis zurück (das nächste Mal Anfang Februar 2027), liegen gespeicherte Einträge in der Zukunft: dann „Testdaten zurücksetzen“.
- Neue Startdaten in der App (z. B. neue Spiele) erscheinen im Testraum erst nach „Testdaten zurücksetzen“.
