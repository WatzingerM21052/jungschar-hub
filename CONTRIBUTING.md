# Mitwirken

Danke für dein Interesse am Projekt. Damit der Hub sicher, nachvollziehbar und wartbar bleibt, gelten die folgenden Regeln. Mit deiner Mitarbeit erklärst du dich außerdem mit dem [Verhaltenskodex](CODE_OF_CONDUCT.md) einverstanden.

## Datenschutz zuerst

- **Keine echten personenbezogenen Daten** im Repository, in Issues, Pull Requests, Screenshots oder Testdaten. Beispieldaten sind immer erfunden.
- **Keine Fotos von Kindern**, auch nicht in Screenshots.
- **Keine Gesundheitsdaten**, auch keine realistisch wirkenden Kombinationen aus Name und Allergie.
- Jede neue Funktion, die personenbezogene Daten verarbeitet, braucht einen Eintrag im Entscheidungslog (`docs/entscheidungen/`) und muss zum Konzept passen (Kap. 6, Verarbeitungstätigkeiten). Neue Verarbeitungszwecke werden vor dem Echtbetrieb vom diözesanen Datenschutzreferat freigegeben.
- Keine neuen Drittanbieter (CDNs, Schriften, Tracking, Dienste außerhalb der EU) ohne Entscheidungseintrag.

## Ablauf

1. **Issue** anlegen oder ein bestehendes übernehmen. Bei größeren Änderungen bitte vorher abstimmen.
2. **Branch** von `main` erstellen: `feat/<thema>`, `fix/<thema>` oder `docs/<thema>`.
3. **Commits** klein und aussagekräftig halten, Betreff mit Bereich und kurzer Beschreibung:
   - `Kalender: Abo mit widerrufbarem Token`
   - `Galerie: Löschfristen ergänzen`
   - `Fix: Lager-Paket löscht sich nach Ablauf`
4. **Pull Request** mit ausgefülltem Template, inklusive Datenschutz-Checkliste.
5. Nach Review und grüner CI wird per **Squash-Merge** zusammengeführt.

## Qualität vor dem Pull Request

Im Ordner `apps/web`:

```sh
npm run lint                   # Prettier und ESLint
npm run check                  # svelte-check
npm run test:unit -- --run     # Vitest
npm run build                  # fängt fehlerhaftes CSS ab, das der Dev-Server übergeht
npm run test:e2e               # Playwright
```

- Datumsabhängige Tests relativ zur Demo-Uhr schreiben, nie mit festen Kalendertagen.
- Änderungen für den Dunkelmodus nur über Tokens bzw. Regeln unter `:root[data-modus='dunkel']`. Der helle Modus bleibt unverändert.
- Neue Seiten und Komponenten mit dem Kontrast-Scan prüfen (`tools/darstellung/kontrast-scan.mjs`).
- Weitere Hinweise und bekannte Stolperfallen: [docs/entwicklung.md](docs/entwicklung.md).

## Dokumentation

- Das Konzept (`docs/konzept/konzept-v2.md`) ist die gemeinsame Grundlage. Ändert sich eine Entscheidung, wird das Konzept im selben Pull Request angepasst.
- Getroffene Entscheidungen kommen als eigene Datei in `docs/entscheidungen/` (Vorlage dort).
- Jedes Thema hat ein Dokument (Überblick in `docs/README.md`): Projektstand in `docs/STAND.md`, Technik und Arbeitsweise in `docs/entwicklung.md`, Datenschutzfragen in `docs/datenschutz.md`.
- Quellen werden **verlinkt**, nicht als Datei abgelegt (siehe `docs/quellen/README.md`).

## Lizenz von Beiträgen

Das Projekt steht unter der [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0-only). Beiträge werden unter derselben Lizenz angenommen („inbound = outbound“).

Mit einem Pull Request bestätigst du, dass du den Beitrag selbst erstellt hast oder berechtigt bist, ihn unter dieser Lizenz einzubringen, im Sinne des [Developer Certificate of Origin 1.1](https://developercertificate.org/). Bitte signiere deine Commits mit `git commit -s`.

Das Urheberrecht an deinem Beitrag bleibt bei dir. Rechte an Projektname und Logo werden durch Beiträge nicht übertragen oder erworben, siehe [TRADEMARKS.md](TRADEMARKS.md).

Fremde Inhalte (Bilder, Schriften, Texte) nur mit geklärter, kompatibler Lizenz und mit Quellenangabe.

## Sprache

Dokumentation, Issues und Commit-Nachrichten auf **Deutsch**, Bezeichner im Code nach den bestehenden Konventionen des jeweiligen Moduls.
