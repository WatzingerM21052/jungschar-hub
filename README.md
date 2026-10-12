# Jungschar- & Ministranten-Hub Hofkirchen/Tr.

Mobile Web-Plattform (PWA) für die Jungschar- und Ministrant*innen-Arbeit der Pfarre Hofkirchen/Tr.: Termine, Anmeldungen, Lager-Logistik, Mini-Dienste und eine Toolbox für Gruppenleiter*innen. Langfristig soll sie ein Vorzeigemodell für die Katholische Jungschar OÖ werden.

> **Status: Konzeptphase.** Es gibt noch keinen Code. Echte Daten von Kindern, Eltern oder Leiter*innen dürfen erst verarbeitet werden, wenn die Freigabe durch das diözesane Datenschutzreferat vorliegt (siehe Konzept, Kap. 5.2 und Phase 0).

## Dokumente

| Dokument | Inhalt |
|---|---|
| [docs/konzept/konzept-v2.md](docs/konzept/konzept-v2.md) | **Aktuelles Gesamtkonzept**: Module, Rollen, Datenschutz, Kinderschutz, KI, Architektur, Roadmap, offene Entscheidungen, Quellen |
| [docs/konzept/entwurf-v1.pdf](docs/konzept/entwurf-v1.pdf) | Ursprünglicher Entwurf (v1), zur Nachvollziehbarkeit |
| [docs/entscheidungen/](docs/entscheidungen/) | Entscheidungslog (offene Fragen E1–E11 und getroffene Entscheidungen) |
| [docs/quellen/](docs/quellen/) | Wie wir mit Quellen umgehen (nur Links, keine fremden Dokumente im Repo) |

## Roadmap auf einen Blick

| Phase | Inhalt | Voraussetzung |
|---|---|---|
| 0 – Klärung & Governance | Pfarre, KJS OÖ, Datenschutzreferat, DSFA, AVV, Einwilligungstexte, Prototyp mit Fantasiedaten | – |
| 1 – MVP risikoarm | Termine, Infos, Fundbüro, Leiter-Toolbox (Links), Hilfe- & Kinderschutz-Seite | Freigabe Phase 1 |
| 2 – Anmeldung & Lager | Eltern-Center, Notfall-Vault, Lager-Modus offline, Küche, Galerie | DSFA freigegeben |
| 3 – Minis & Kids | Mini-App-Integration bzw. Tausch, Abenteuer-Pass, QR-Rallye, Glossar | Abstimmung mit der KJSÖ |
| 4 – KI-Buddy (Leiter*innen) | KI-Gateway mit PII-Filter, Kennzeichnung, Einschulung | DSFA-Nachtrag |
| 5 – Vorzeigemodell OÖ | DiLK, Projektgruppe der Diözesanleitung, mehrere Pfarren | Neues Verantwortlichkeitsmodell |

Der Fortschritt wird über **Milestones** und **Issues** in diesem Repository verfolgt.

## Grundregeln für dieses Repository

1. **Niemals echte personenbezogene Daten committen**: keine Namen, Fotos, Listen oder Exporte von Kindern, Eltern oder Leiter*innen. Test- und Beispieldaten sind immer erfunden.
2. **Keine Zugangsdaten oder Schlüssel committen.** Secrets gehören in `.env`-Dateien (ignoriert) bzw. in den Secret-Store der Hosting-Plattform.
3. **Keine fremden Dokumente** (KJS-Behelfe, Diözesan-PDFs) einchecken, nur verlinken. Grund: Urheberrecht.
4. Änderungen laufen über **Pull Requests**, mit der Datenschutz-Checkliste im PR-Template.

Details: [CONTRIBUTING.md](CONTRIBUTING.md) · Sicherheitsprobleme melden: [SECURITY.md](SECURITY.md)

## Lizenz

Privates Repository, alle Rechte vorbehalten. Eine Open-Source-Lizenz wird erst entschieden, wenn klar ist, wer das Projekt trägt (Pfarre, KJS OÖ).
