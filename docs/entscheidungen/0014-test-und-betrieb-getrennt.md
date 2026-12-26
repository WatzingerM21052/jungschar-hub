# 0014 – Testdaten und echter Betrieb sind getrennte Räume

> Die eigene, reduzierte Ansicht für echte Konten ist durch 0015 ersetzt. Die Trennung der Räume gilt weiter.

- **Status:** angenommen
- **Datum:** 2026-12-25
- **Entschieden von:** Projektleitung, Umsetzung im Projekt
- **Bezug:** schließt den offenen Punkt aus [0013](0013-kein-test-code.md)

## Kontext

Bisher gab es am Server nur den Raum `testdaten`. Auch eingeladene Konten landeten dort. Der echte Betrieb braucht einen eigenen, leeren Raum. Das Testkonto mit seinen Testdaten soll daneben bestehen bleiben.

## Entscheidung

- **Zwei Räume in einer Datenbank:** `testdaten` für das Testkonto, `betrieb` für alle echten Konten. Der Raum steht am Konto und ändert sich nie.
- **Einladungen gelten nur im eigenen Raum.** Rollen haben keinen Raum. Ein Link aus dem Testraum gäbe einem echten Konto sonst Rechte im Betrieb. Geprüft wird vor dem Einlösen und noch einmal im SQL. `test/raeume.test.ts` probiert fremde Kennungen in beide Richtungen.
- **Der erste Admin entsteht über einen einmaligen Link.** `npm run erster-admin` in `apps/api` trägt ihn direkt in die Datenbank ein. Das kann nur, wer Zugang zum Cloudflare-Konto hat. Der Link gilt eine Stunde und einmal. Sobald es im Betrieb einen Admin gibt, ist der Weg zu.
- **Vom Schlüssel liegt nur SHA-256 in der Datenbank,** ohne `PFEFFER`, den das Werkzeug nicht kennt. Bei 256 Bit Zufall lässt er sich daraus nicht erraten.
- **Adminrechte gelten erst mit Passkey oder zweitem Faktor,** wie bei jeder Leitung ([0010](0010-einladungen-und-rollen.md)).
- **Ein Admin kann weitere ernennen** (seit [0021](0021-ursprungs-admin-und-verwaltung.md) nur ein Ursprungs-Admin), bestätigt wie in [0012](0012-bestaetigen-und-passwort-vergessen.md). Das geht nur für Leitung im selben Raum mit Passkey oder zweitem Faktor. Niemand ändert die eigenen Adminrechte, und es bleibt immer mindestens ein Admin, auch wenn zwei einander gleichzeitig entfernen. Das Protokoll hält beides fest.
- **Die App zeigt echten Konten keine Testpersonen.** Sie sehen nur Seiten, die der Server schon trägt, und die Ideenkiste. Testkonto und echtes Konto am selben Gerät teilen sich keine Daten.
- **Die E-Mail des Testkontos lässt sich ändern,** bestätigt wie ein neues Passwort ([0012](0012-bestaetigen-und-passwort-vergessen.md)). Für echte Konten kommt das erst, wenn die App neue Adressen per E-Mail bestätigen kann.

## Folgen

- Eine E-Mail-Adresse gehört zu genau einem Konto, über beide Räume. Das echte Konto braucht also eine andere Adresse als das Testkonto.
- **Offen:** Rezepte und Vorlagen für Briefe und Aktionen liegen im Leitungsraum mit den Testpersonen und sind für echte Konten noch nicht erreichbar. Echte Personendaten kommen erst nach der Datenschutzprüfung.
