# Jungschar- & Ministranten-Hub Hofkirchen/Tr.

Mobile Web-Plattform (PWA) für die Jungschar- und Ministrant*innen-Arbeit der Pfarre Hofkirchen/Tr.: Termine, Anmeldungen, Lager-Logistik, Mini-Dienste und eine Toolbox für Gruppenleiter*innen. Langfristig soll sie ein Vorzeigemodell für die Katholische Jungschar OÖ werden.

> **Status: Phase 1 im Bau, Testversion live** (https://watzingerm21052.github.io/jungschar-hub/). Gebaut und getestet wird ausschließlich mit **Fantasiedaten**. Vor der öffentlichen Nutzung mit echten Daten holen wir die Freigabe von Pfarre und diözesanem Datenschutzreferat ein (siehe Konzept, Kap. 5.2 und Phase 0).

## Dokumente

| Dokument | Inhalt |
|---|---|
| [docs/README.md](docs/README.md) | **Wegweiser** durch alle Dokumente |
| [docs/STAND.md](docs/STAND.md) | **Projektstand & Übergabe**: was fertig ist, Stolperfallen, nächste Schritte (zuerst lesen) |
| [docs/datenschutz-pruefliste.md](docs/datenschutz-pruefliste.md) | Fragen an den Datenschutzreferenten, gesammelt bis zur Prüfung vor dem Go-live |
| [docs/konzept/konzept-v2.md](docs/konzept/konzept-v2.md) | **Aktuelles Gesamtkonzept**: Module, Rollen, Datenschutz, Kinderschutz, KI, Architektur, Roadmap, offene Entscheidungen, Quellen |
| [docs/konzept/entwurf-v1.pdf](docs/konzept/entwurf-v1.pdf) | Ursprünglicher Entwurf (v1), zur Nachvollziehbarkeit |
| [docs/design-rework-2.0/](docs/design-rework-2.0) | **Design Rework 2.0**: verbindlicher Design- und UX-Brief und Arbeitsauftrag (ab 2. November 2026) |
| [docs/entscheidungen/](docs/entscheidungen) | Entscheidungslog (offene Fragen E1–E11 und getroffene Entscheidungen) |
| [docs/quellen/](docs/quellen) | Wie wir mit Quellen umgehen (nur Links, keine fremden Dokumente im Repo) |

## Roadmap auf einen Blick

| Phase | Inhalt | Voraussetzung für den Echtbetrieb |
|---|---|---|
| 1 – MVP | Termine, Infos, Fundbüro, Leiter-Toolbox (eigene Spielesammlung + Links), Hilfe- & Kinderschutz-Seite | Freigabe (Phase 0) |
| 2 – Anmeldung & Lager | Eltern-Center, Familienprofil mit Notfalldaten, Lager-Modus offline, Küche, Galerie | DSFA freigegeben |
| 3 – Minis & Kids | Eigener Dienstplan mit Tausch, Abenteuer-Pass, QR-Rallye, Glossar | Abstimmung mit den Mini-Verantwortlichen |
| 4 – KI | Glossar-Erklärer (alle), Kreativ-Assistent (Leiter*innen) | DSFA-Nachtrag |
| 5 – Vorzeigemodell OÖ | Mehrere Pfarren | Neues Verantwortlichkeitsmodell |
| **0 – Freigabe vor dem Go-live** | Pfarre, KJS OÖ, Datenschutzreferat, DSFA, AVV, Einwilligungstexte | Tor vor der öffentlichen Nutzung |

Der Fortschritt wird über **Milestones** und **Issues** in diesem Repository verfolgt.

## Entwicklung

Voraussetzung: Node.js 24.

```sh
npm install                 # alle Abhängigkeiten (Workspaces apps/web und apps/api)
npm run dev:web             # Frontend: http://localhost:5173
npm run dev:api             # Backend (Wrangler): http://localhost:8787
npm run check               # Typprüfung Frontend + Backend
npm test                    # Unit-Tests Frontend + Backend
npm run test:e2e -w @jungschar-hub/web   # E2E-Tests im Handy- und PC-Format
```

| Ordner | Inhalt |
|---|---|
| `apps/web` | SvelteKit-Frontend (statisch, GitHub Pages) |
| `apps/api` | Hono-Backend (Cloudflare Workers, D1/R2 mit EU-Jurisdiktion) |
| `docs/` | Stand, Konzept, Entscheidungen, Prüfliste, Spezifikationen, Pläne, Verlauf (siehe `docs/README.md`) |

Pushes auf `main` deployen das Frontend automatisch auf GitHub Pages, aber nur wenn alle Tests grün sind.

## Grundregeln für dieses Repository

1. **Niemals echte personenbezogene Daten committen**: keine Namen, Fotos, Listen oder Exporte von Kindern, Eltern oder Leiter*innen. Test- und Beispieldaten sind immer erfunden.
2. **Keine Zugangsdaten oder Schlüssel committen.** Secrets gehören in `.env`-Dateien (ignoriert) bzw. in den Secret-Store der Hosting-Plattform.
3. **Keine fremden Dokumente** (KJS-Behelfe, Diözesan-PDFs) einchecken, nur verlinken. Grund: Urheberrecht.
4. Änderungen laufen über **Pull Requests**, mit der Datenschutz-Checkliste im PR-Template.

Details: [CONTRIBUTING.md](CONTRIBUTING.md) · Sicherheitsprobleme melden: [SECURITY.md](SECURITY.md)

## Lizenz und Urheberrecht

Der Jungschar- & Ministranten-Hub ist freie Open-Source-Software und steht unter der **GNU Affero General Public License v3.0 (AGPL-3.0-only)**.

Copyright © 2026 Matthias Watzinger. Alle Rechte vorbehalten, soweit sie nicht ausdrücklich durch die Lizenz eingeräumt werden.

Die Lizenz erlaubt die Nutzung, Untersuchung, Veränderung und Weitergabe der Software unter ihren jeweiligen Bedingungen. Insbesondere müssen abgeleitete und weitergegebene Versionen die Anforderungen der AGPL-3.0 erfüllen. Dies gilt auch für die Bereitstellung veränderter Versionen als Netzwerkdienst.

**Projektidentität und Markenrechte:** Die Open-Source-Lizenz gewährt keine Rechte an Projektname, Logo, Kennzeichen oder sonstiger Markenidentität des Jungschar-Hubs. Eine Verwendung zur Kennzeichnung eines eigenständigen Angebots oder einer offiziellen Projektfortführung bedarf einer gesonderten Zustimmung.

Details zu Urheberrecht, Markenverwendung und Beiträgen externer Entwickler sind in `COPYRIGHT`, `TRADEMARKS.md` und `CONTRIBUTING.md` geregelt.

Die Lizenz bezieht sich ausschließlich auf die vom Projekt tatsächlich lizenzierten Bestandteile. Fremde Abhängigkeiten, Medien, Schriftarten und sonstige Drittanbieter-Inhalte unterliegen ihren jeweiligen eigenen Lizenzbedingungen.
