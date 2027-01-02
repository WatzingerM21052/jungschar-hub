# Jungschar- & Ministranten-Hub Hofkirchen/Tr.

[![CI](https://github.com/WatzingerM21052/jungschar-hub/actions/workflows/ci.yml/badge.svg)](https://github.com/WatzingerM21052/jungschar-hub/actions/workflows/ci.yml)
[![Lizenz: AGPL-3.0](https://img.shields.io/badge/Lizenz-AGPL--3.0-blue.svg)](LICENSE)

Eine mobile Web-App (PWA) für die Jungschar- und Ministrant*innen-Arbeit der Pfarre Hofkirchen an der Trattnach. Sie bündelt Termine, Anmeldungen, Lager-Logistik, Mini-Dienste und Werkzeuge für Gruppenleiter*innen an einem Ort, entworfen von Anfang an nach den Grundsätzen von Datenschutz und Kinderschutz.

**Testversion:** https://app.jungschar-hub.workers.dev/

> **Projektstatus:** Phase 1 (MVP) in Entwicklung. Die Testversion arbeitet ausschließlich mit erfundenen Daten. Der davon getrennte echte Betrieb wird Bereich für Bereich angeschlossen und enthält noch keine Daten von Kindern und Familien ([Projektstand](docs/STAND.md)). Bevor sie dazukommen, werden Pfarre und diözesanes Datenschutzreferat eingebunden (Phase 0, siehe Roadmap).

## Funktionen

| Bereich        | Inhalt                                                                                 |
| -------------- | -------------------------------------------------------------------------------------- |
| Kalender       | Gruppenstunden, Aktionen und Gottesdienste; Filter nach Kind bzw. Gruppe, Kalender-Abo |
| Aktionen       | Ausschreibung, Anmeldung, Warteliste, Mitbringliste, Fahrgemeinschaften, offline       |
| Minis          | Dienstplan, Zusagen, Tauschbörse, Dienstverlauf, Mini-Führerschein                     |
| Eltern-Bereich | Stammblatt mit Notfalldaten, Einwilligungen und Widerruf, Umfragen, Löschanträge       |
| Leitungsraum   | Gruppenverwaltung, Anwesenheit, Abzeichen, Anmeldelisten, Küchenübersicht              |
| Verwaltung     | Rollen und Rechte, Einteilung auf Zeit, Protokoll mit Aufbewahrungsfristen, Papierkorb |
| Spielesammlung | über 340 Spiele, dazu Gruppenstunden, Spielgeschichten und Rituale                     |
| Hilfe & Schutz | Notrufnummern und Beratungsstellen für Kinder und Erwachsene                           |
| Darstellung    | zwölf Themes, Hell/Dunkel, offline nutzbar und installierbar                           |

## Grundsätze

- **Datensparsamkeit:** Jede Verarbeitung personenbezogener Daten ist im Konzept mit Zweck, Rechtsgrundlage, Sichtbarkeit und Löschfrist beschrieben.
- **Kinderschutz:** Erwachsene erhalten keine Wege, Kinder privat zu kontaktieren. Zugriffe auf sensible Daten werden protokolliert.
- **Keine Drittanbieter im Frontend:** keine CDNs, externen Schriften oder Tracker.
- **Speicherung in der EU:** Datenbank und Dateispeicher werden mit EU-Jurisdiktion betrieben.

## Technik

| Teil     | Technologie                                                                                                                            |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | SvelteKit 3 mit Svelte 5, TypeScript, statisch gebaut, Service Worker für den Offline-Betrieb                                          |
| Backend  | Hono auf Cloudflare Workers; ein Worker liefert App und API unter einer Adresse                                                        |
| Daten    | Cloudflare D1 für strukturierte Daten (Konten, Termine, Texte), Cloudflare R2 für Fotos, Videos und Dateien, beide mit EU-Jurisdiktion |
| Tests    | Vitest (Unit- und Komponententests), Playwright (E2E im Handy- und Desktop-Format)                                                     |
| CI/CD    | GitHub Actions: Typprüfung, Tests, Secret-Scan und Datenschutz-Prüfung bei jedem Pull Request; Deployment nur nach grünen Tests        |

## Entwicklung

Voraussetzung: Node.js 24.

```sh
npm install                                # Abhängigkeiten (Workspaces apps/web und apps/api)
npm run dev:web                            # Frontend unter http://localhost:5173
npm run dev:api                            # Backend (Wrangler) unter http://localhost:8787
npm run check                              # Typprüfung
npm test                                   # Unit-Tests
npm run test:e2e -w @jungschar-hub/web     # E2E-Tests
```

| Ordner     | Inhalt                                                  |
| ---------- | ------------------------------------------------------- |
| `apps/web` | SvelteKit-Frontend                                      |
| `apps/api` | Hono-Backend                                            |
| `tools`    | Hilfsskripte, z. B. Kontrastprüfung für den Dunkelmodus |
| `docs`     | Konzept, Entscheidungen, Projektstand, Spezifikationen  |

## Roadmap

| Phase                 | Inhalt                                                            | Voraussetzung für den Echtbetrieb        |
| --------------------- | ----------------------------------------------------------------- | ---------------------------------------- |
| 0 – Freigabe          | Pfarre, KJS OÖ, Datenschutzreferat, DSFA, AVV, Einwilligungstexte | gilt vor jeder Nutzung mit echten Daten  |
| 1 – MVP               | Termine, Infos, Fundbüro, Spielesammlung, Hilfe & Kinderschutz    | Phase 0                                  |
| 2 – Anmeldung & Lager | Eltern-Bereich, Notfalldaten, Lager-Modus offline, Küche, Galerie | DSFA freigegeben                         |
| 3 – Minis & Kids      | Dienstplan mit Tausch, Abenteuer-Pass, QR-Rallye, Glossar         | Abstimmung mit den Mini-Verantwortlichen |
| 4 – KI-Funktionen     | Glossar-Erklärer, Kreativ-Assistent für Leiter*innen              | DSFA-Nachtrag                            |
| 5 – Mehrere Pfarren   | Betrieb für weitere Pfarren                                       | neues Verantwortlichkeitsmodell          |

Der Fortschritt wird über Issues und Milestones verfolgt.

## Dokumentation

| Dokument                                                 | Inhalt                                                                |
| -------------------------------------------------------- | --------------------------------------------------------------------- |
| [docs/README.md](docs/README.md)                         | Überblick über alle Dokumente                                         |
| [docs/STAND.md](docs/STAND.md)                           | Projektstand und nächste Schritte                                     |
| [docs/funktionen.md](docs/funktionen.md)                 | Funktionen und Aufbau der App                                         |
| [docs/entwicklung.md](docs/entwicklung.md)               | Technik, Befehle, Arbeitsweise                                        |
| [docs/datenschutz.md](docs/datenschutz.md)               | Dienstleister, Datenflüsse, Prüfliste für die Datenschutzprüfung      |
| [docs/konzept/konzept-v2.md](docs/konzept/konzept-v2.md) | Gesamtkonzept: Module, Rollen, Datenschutz, Kinderschutz, Architektur |
| [docs/entscheidungen/](docs/entscheidungen)              | Architektur- und Projektentscheidungen                                |

## Mitwirken

Beiträge sind willkommen. Bitte vorher [CONTRIBUTING.md](CONTRIBUTING.md) und den [Verhaltenskodex](CODE_OF_CONDUCT.md) lesen. Die wichtigsten Regeln:

1. Niemals echte personenbezogene Daten committen, auch nicht in Tests, Screenshots oder Issues.
2. Keine Zugangsdaten oder Schlüssel im Repository.
3. Keine fremden Dokumente (z. B. KJS-Behelfe) einchecken, nur verlinken.
4. Änderungen laufen über Pull Requests mit Datenschutz-Checkliste.

Sicherheitslücken bitte vertraulich melden, siehe [SECURITY.md](SECURITY.md).

## Lizenz und Urheberrecht

Der Jungschar- & Ministranten-Hub ist freie Open-Source-Software und steht unter der **GNU Affero General Public License v3.0 (AGPL-3.0-only)**.

Copyright © 2026 Matthias Watzinger. Alle Rechte vorbehalten, soweit sie nicht ausdrücklich durch die Lizenz eingeräumt werden.

Die Lizenz erlaubt die Nutzung, Untersuchung, Veränderung und Weitergabe der Software unter ihren jeweiligen Bedingungen. Insbesondere müssen abgeleitete und weitergegebene Versionen die Anforderungen der AGPL-3.0 erfüllen. Dies gilt auch für die Bereitstellung veränderter Versionen als Netzwerkdienst.

**Projektidentität und Markenrechte:** Die Open-Source-Lizenz gewährt keine Rechte an Projektname, Logo, Kennzeichen oder sonstiger Markenidentität des Jungschar-Hubs. Eine Verwendung zur Kennzeichnung eines eigenständigen Angebots oder einer offiziellen Projektfortführung bedarf einer gesonderten Zustimmung.

Details zu Urheberrecht, Markenverwendung und Beiträgen externer Entwickler sind in [COPYRIGHT](COPYRIGHT), [TRADEMARKS.md](TRADEMARKS.md) und [CONTRIBUTING.md](CONTRIBUTING.md) geregelt.

Die Lizenz bezieht sich ausschließlich auf die vom Projekt tatsächlich lizenzierten Bestandteile. Fremde Abhängigkeiten, Medien, Schriftarten und sonstige Drittanbieter-Inhalte unterliegen ihren jeweiligen eigenen Lizenzbedingungen.
