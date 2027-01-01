# 0043: Rezepte aus Link und Foto

Stand: 1.1.2027. Ergänzt den Import aus Text, PDF und Datei.

## Link

- **Der Server holt die Seite,** weil Browser fremde Seiten nicht lesen dürfen. Zurück gibt er nur die Rezeptdaten, die viele Kochseiten für Suchmaschinen mitliefern (schema.org `Recipe`), nie die Seite selbst.
- **Strenge Regeln, weil die Adresse von Leuten kommt:** nur Leitung mit starkem Login und Recht „planen“, nur https ohne eigenen Port, keine IP-Adressen, keine internen Namen, nicht unsere eigene Adresse. Jede Weiterleitung wird neu geprüft, höchstens vier. Nach 2 MB oder 12 Sekunden ist Schluss.
- **Gespeichert** wird der Link als Quelle beim Rezept. Nur im echten Konto, der Testbereich hat keinen Server.
- **Grenze:** Seiten ohne Rezeptdaten oder mit Sperre gegen Programme gehen nicht. Dann hilft „Text einfügen“. Fremde Bilder übernimmt die App nicht.

## Foto

- **Gelesen wird am Gerät** mit Tesseract (Apache-2.0) und deutschen Sprachdaten (MIT). Das Foto verlässt das Gerät nicht. Die rund 5 MB kommen von unserer Adresse, erst beim ersten Foto, und gehören nicht zum Offline-Paket.
- **Der Text landet zuerst im Textfeld,** zum Vergleichen und Ausbessern. Typische Verwechslungen wie „11 Milch“ statt „1 l Milch“ bessert die App selbst aus.
- **Grenze:** Gedrucktes klappt gut, Handschrift meist nicht.
