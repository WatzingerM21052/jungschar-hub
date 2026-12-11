# Struktur-Audit (Paket 6, 30.11.2026)

**Entschieden 1.12.:** Nr. 1–8 und 11 umgesetzt (siehe `STAND.md` §0), Nr. 9 und 10 bleiben bewusst so, Nr. 12 wird vor dem Echtbetrieb entschieden.

Nur ein Vorschlag. Umgesetzt wird erst, was die Projektleitung freigibt. Grundlage: alle
46 Seiten unter `apps/web/src/routes`, `lib/navigation.ts` (Handy-Leiste, Menü
`/mehr`, PC-Seitenleiste, Profilmenü, Footer), Rundgang als Katrin (GL Füchse
und Mutter von Ben).

## Was gut ist

- Feste vier Punkte am Handy, PC-Seitenleiste baut auf demselben Menü auf.
- Ein Punkt „Leitungsraum“, keine zweite Leiste.
- Kalender zentral, „Planen“ aufgelöst, Archiv als zentrale Seite.
- Stammblatt seit Paket 5 bei Familie und Leitung gleich aufgebaut.

## Befunde und Vorschläge

Reihenfolge = meine Empfehlung (Nutzen zuerst). Aufwand: S klein, M mittel, L groß.

| Nr | Befund | Vorschlag | Aufwand |
|----|--------|-----------|---------|
| 1 | **Aktionen hat drei Namen für die Leitung:** Aktivitäten → „Aktionen“ (`/aktionen`, Katalog), Organisation → „Anmeldungen & Küche“ (`/leitung/aktionen`), dessen Seite aber „Aktionen“ heißt, und die Leitungsraum-Karte „Aktionen“ → `/leitung/aktionen`. Zwei Seiten mit derselben Überschrift. | Leitungsseite überall **„Anmeldungen & Küche“** nennen (Menü, Karte, Seitentitel). `/aktionen` bleibt der Katalog für alle. | S |
| 2 | **Menüpunkt „Infos“ öffnet eine Seite „Neuigkeiten“** (seit Paket 3). | Menüpunkt in **„Neuigkeiten“** umbenennen (Hinweis „Infos der Leitung, neue Aktionen und Alben“), Filter „Infos“ bleibt vorgewählt. | S |
| 3 | **Einstellungen → „Fotos“** ist nur eine Liste von Links ins Stammblatt (die Zustimmungen stehen seit D2 dort). Doppelt. | Abschnitt streichen. | S |
| 4 | **Einstellungen → „Abenteuer-Pass“** (Ansicht des Passes) liegt weit weg vom Pass. | Umschalter direkt auf die Seite **Abenteuer-Pass** (`/mehr/pass`), aus den Einstellungen nehmen. | S |
| 5 | **Fünf alte Umleitungsseiten** (`/leitung/abzeichen`, `/gruppen`, `/info`, `/planen`, `/termine`). Im Code verlinkt sie niemand mehr, es gibt noch keine echten Nutzer mit alten Lesezeichen. | Löschen (samt Tests auf die Umleitung). | S |
| 6 | **Archiv ohne festen Platz in der Navigation:** nur über kleine „Archiv“-Links auf einzelnen Seiten erreichbar. | Unter **Entdecken** als vierter Punkt „Archiv“ (Hinweis „Vergangenes und Erledigtes, mit Suche“). | S |
| 7 | **Zu viele Übersichtsseiten:** `/mehr` (Menü), `/aktivitaeten`, `/mein-bereich`, `/entdecken`, `/organisation` und im Profil noch „Deine Bereiche“ – sechs Kachel-Übersichten für dieselben Ziele. | „Deine Bereiche“ im Profil streichen (Profil = Person und Familie). Die Kategorie-Übersichten bleiben, weil die PC-Seitenleiste auf sie verlinkt. | S |
| 8 | **Profil / Einstellungen / Konto & Sicherheit:** drei Seiten im Profilmenü; „Familie“ steht im Profil, Benachrichtigungen und Darstellung in den Einstellungen, Passwort im Konto. Die Trennung ist für Eltern schwer zu erraten. | Lassen, aber jede Seite bekommt im Kopf einen Satz, was dort steht (und was nicht), und Querverweise. Zusammenlegen wäre L und bringt wenig. | S |
| 9 | **Wege zum eigenen Kind sind viele:** Mein Bereich → Meine Kinder, Leitungsraum-Karte „Meine Kinder“, Profil → Familie, Einstellungen → Fotos (siehe 3), Stammblatt der Leitung → „Zu Meine Kinder“. | Nach 3 und 7 bleiben die sinnvollen drei (Menü, Leitungsraum-Karte für GL mit Kindern, Hinweis im Leitungs-Stammblatt). Nichts weiter tun. | – |
| 10 | **Zwei Minis-Punkte für die Leitung:** Aktivitäten → „Minis“ (`/minis`, Sicht der Familien/Minis) und Organisation → „Minis-Dienstplan“ (`/leitung/minis`). Nur für Minis-Verantwortliche doppelt. | Lassen: verschiedene Aufgaben (anschauen vs. führen), Namen sind schon verschieden. | – |
| 11 | **Bausteine-Seite `/muster`** ist im echten Build erreichbar (Entwicklerseite). | Nur im Testbetrieb ausliefern (wie das Testdaten-Banner) oder ganz in die Tests verschieben. | S |
| 12 | **Adressen passen nicht zur Navigation:** „Mein Bereich“ liegt unter `/mehr/kinder`, `/mehr/infos`, `/mehr/pass` (historisch, „Mehr“ gibt es so nicht mehr). | Optional `/mein-bereich/kinder` usw., alte Pfade leiten um. Viele Tests betroffen, nur Kosmetik. **Empfehlung: erst vor dem Echtbetrieb.** | L |

## Empfehlung

Jetzt **1–7, 8 und 11** als ein Paket (alles klein, deutlich aufgeräumter),
9 und 10 bewusst so lassen, 12 vor dem Echtbetrieb entscheiden.
