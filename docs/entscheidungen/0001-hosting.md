# 0001 – Hosting: GitHub Pages + Cloudflare (EU-Jurisdiktion)

- **Status:** angenommen. Für die Notfalldaten in Phase 2 wird die Wahl dem diözesanen Datenschutzreferat vorgelegt.
- **Datum:** 2026-10-13
- **Entschieden von:** Projektleitung
- **Bezug:** Issue #7, Konzept Kap. 6.9 und 11.2, offene Entscheidung E5

## Kontext

Der Hub braucht ein Frontend (PWA), ein Backend (API, Authentifizierung), eine Datenbank und einen Dateispeicher (Fotos). Gewünscht ist ein einfacher, kostengünstiger Betrieb, den die Projektleitung schon kennt (gleicher Aufbau wie bei Lumina Chronica). Das Konzept empfahl ursprünglich einen EU-Anbieter, weil Gesundheitsdaten von Kindern verarbeitet werden.

## Entscheidung

| Komponente      | Lösung                                                                                                                                        |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend (PWA)  | **GitHub Pages**, Deployment per GitHub Actions aus diesem privaten Repo                                                                      |
| Backend / API   | **Cloudflare Workers**                                                                                                                        |
| Datenbank       | **Cloudflare D1**, angelegt mit `--jurisdiction=eu` (Daten werden nur in EU-Rechenzentren gespeichert; lässt sich nur beim Anlegen festlegen) |
| Dateien (Fotos) | **Cloudflare R2** mit EU-Jurisdiktion                                                                                                         |
| Domain          | später, z. B. `.at` bei IONOS. Die Nameserver zeigen auf Cloudflare.                                                                          |

## Begründung und Alternativen

- **Sicherheit:** GitHub Pages liefert nur die statischen App-Dateien aus. Personenbezogene Daten gehen ausschließlich per HTTPS an das Backend und werden nur in D1/R2 (EU) gespeichert.
- **Bekannter Aufbau:** Gleiche Architektur wie bei Lumina Chronica, damit weniger Einarbeitung und weniger Fehler.
- **Alternativen:**
  - **Cloudflare Pages** statt GitHub Pages: gleichwertig, ein Anbieter weniger. Das ist der Plan B, falls GitHub Pro für Pages aus dem privaten Repo wegfällt.
  - **EU-Hoster** (AT/DE) für das Backend: datenschutzrechtlich am stärksten, aber mehr Betriebsaufwand (Server, Updates, Backups).
- **Restrisiko:** Cloudflare und GitHub sind US-Unternehmen (beide unter dem EU-US Data Privacy Framework zertifiziert). Trotz EU-Speicherort bleibt ein theoretischer Zugriff durch US-Behörden möglich (CLOUD Act). Für Phase 1 ohne sensible Daten ist das unkritisch. Für die Gesundheitsdaten in Phase 2 wird es in der DSFA dargestellt und mit dem Datenschutzreferat abgestimmt. ⚖️

## Folgen

- **Portabilität:** Das Backend wird mit einem Framework geschrieben, das nicht an Cloudflare gebunden ist (z. B. Hono). Die Datenbankzugriffe laufen über eine eigene Schicht. Verlangt das Datenschutzreferat EU-Hosting, wird nur das Backend umgezogen.
- **Pflicht:** D1-Datenbanken und R2-Buckets werden immer mit EU-Jurisdiktion angelegt. Das kommt in die Setup-Anleitung.
- **Frontend ohne Drittanbieter:** Keine CDNs, externen Fonts oder Tracker, alles selbst gehostet (Konzept Kap. 6.9).
- **Pages-Seite ist öffentlich:** Der Code bleibt privat, die ausgelieferte App ist aber öffentlich abrufbar. Bis zur Freigabe zeigt sie nur Fantasiedaten.
- Die Pflichten zu AVV/DPA mit GitHub und Cloudflare werden in Phase 0 dokumentiert.

## Nachtrag 11. Dezember 2026: Trennung von Daten und Dateien

Bestätigt: Strukturierte Daten (Konten, Termine, Texte, Einstellungen) liegen in **D1**, große Dateien (Fotos, Videos, Anhänge) in **R2**. Beide getrennt, beide mit EU-Jurisdiktion. Gründe für R2: keine Gebühren für ausgehenden Datenverkehr, S3-kompatible Schnittstelle, Zugriff nur über das Backend mit kurzlebigen signierten URLs.

Geprüft und verworfen: Groq ist ein Anbieter für KI-Inferenz (Sprachmodelle), kein Dateispeicher, und zudem ein US-Dienst.

Ausweichlösung für große Mengen: **Backblaze B2** (S3-kompatibel, 10 GB frei, darüber deutlich günstiger pro TB als R2; Region EU Central beim Anlegen prüfen). Wird der Speicher vor allem durch Videos groß, wandern die großen Dateien dorthin, ganz oder zusätzlich zu R2. Dafür kapselt das Backend den Dateizugriff in einer eigenen Schicht und merkt sich je Datei den Speicherort. Fotos werden schon beim Hochladen verkleinert (z. B. WebP, längste Seite 2000 px), Videos bekommen eine Längengrenze.
