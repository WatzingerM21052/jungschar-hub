# 0006 – App und API unter einer Adresse bei Cloudflare

- **Status:** angenommen
- **Datum:** 2026-12-23
- **Entschieden von:** Projektleitung
- **Bezug:** Entscheidungen 0001, 0002, 0004, 0005; Backend #38

## Kontext

Die App lag auf GitHub Pages (`github.io`), die API auf Cloudflare (`workers.dev`). Für die Konten brauchen Sitzungen ein Cookie, das kein Skript auslesen kann. Zwischen zwei fremden Websites blockieren manche Browser solche Cookies. GitHub Pages lässt außerdem keine eigenen Sicherheits-Kopfzeilen zu.

## Entscheidung

- **Ein Cloudflare Worker** liefert die App aus und beantwortet `/api/*`. Adresse: https://app.jungschar-hub.workers.dev
- Der Quellcode bleibt auf GitHub. Von dort wird nach jeder Änderung auf `main` ausgeliefert.
- Die alte Adresse auf GitHub Pages leitet mit demselben Pfad weiter (`tools/umleitung`). Dort löst ein eigener Service Worker die gespeicherte alte App ab.
- **Kosten:** Es bleibt beim Gratis-Tarif. Aufrufe der App-Dateien zählen dort nicht, nur Anfragen an die API.

## Alternativen

- **Getrennt lassen, Anmeldung über einen Schlüssel im Browser-Speicher:** Schadcode in der App könnte ihn auslesen. Bei Gesundheitsdaten von Kindern nicht vertretbar.
- **Eigene Domain für beide:** kostet jedes Jahr etwas, kommt vielleicht später.

## Folgen

- Theme, Merkliste und Test-Code sind an die Adresse gebunden und beginnen neu. Wer die App installiert hat, installiert sie einmal neu.
- Ausgeliefert wird nur mit `npm run ausliefern`: Das baut frisch und bricht ab, wenn eine Testadresse der API im Build steht.
- Eine spätere eigene Domain macht Passkeys ungültig, die unter `workers.dev` angelegt wurden. Passwörter gelten weiter.
- Die strenge Content-Security-Policy kommt mit dem Sicherheitspaket ([backend.md](../backend.md)).
