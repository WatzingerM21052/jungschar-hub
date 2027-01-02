# 0054: Sicherung der Datenbank

Datum: 2.1.2027

## Entscheidung

- **Jede Nacht** eine vollständige Kopie der Datenbank in R2 (EU), verschlüsselt mit AES-256-GCM. Der Schlüssel kommt aus `PFEFFER`. Ohne eine Kopie davon außerhalb von Cloudflare ist keine Sicherung lesbar.
- **In kleinen Stücken:** Ein Lauf darf im Gratis-Tarif nur 10 ms rechnen. Zwischen 3 und 5 Uhr (UTC) schreibt jeder Lauf ein Stück und merkt sich, wo es weitergeht. Ändert in dieser Zeit jemand etwas, kann es in der Sicherung fehlen. Das nehmen wir in Kauf.
- **Dauer:** üblich 30 Tage, der Admin stellt 7 bis 30 ein. Kürzer wirkt sofort.
- **Nicht dabei:** Sitzungen, angefangene Anmeldungen, Passwort-Links und Fotos zum Erkennen. Auch die Dateien in R2 (Bilder, Fotos, Videos, Anhänge) sind nicht gesichert.
- **Gelöschtes bleibt gelöscht:** Zwei Auslöser merken sich die Kennung jedes endgültig gelöschten Kindes und Kontos. Beim Wiederherstellen werden sie gleich wieder gelöscht. Was nach der letzten Sicherung gelöscht wurde, kennt die Liste nur, solange es die Datenbank noch gibt.
- **Anzeige:** Die Verwaltung zeigt dem Admin die letzte Sicherung und warnt nach zwei Tagen ohne.
- **Zurückholen** geht nur von Hand, siehe [Entwicklung](../entwicklung.md#sicherung-zurückholen).

## Folgen

- Widerrufene Notfallkarten und Zustimmungen können mit einer alten Sicherung zurückkommen. Nach dem Zurückholen die Familien bitten, ihre Angaben zu prüfen.
