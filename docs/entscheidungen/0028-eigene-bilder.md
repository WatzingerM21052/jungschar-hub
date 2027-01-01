# 0028: Eigene Bilder

Stand: 27.12.2026. Ergänzt 0002 (Speicherort), 0023 (Fundbüro) und 0024 (Galerie).

## Entscheidung

- **Vorlage oder eigenes Bild,** überall mit demselben Dialog: hineinziehen, auswählen, einfügen oder am Handy fotografieren. Zuerst für Aktionen, Titelbilder von Alben und Fundstücke. Die Testversion bietet nur Vorlagen.
- **Hochladen darf nur die Leitung.** Ansehen dürfen alle eingeloggten Konten derselben Jungschar.
- **Nur Sachen und Orte, keine Personen.** Fotos mit Kindern sind etwas anderes: Dafür gelten Einwilligung und Freigabe ([0029](0029-fotos-und-anhaenge.md)).
- **Das Original bleibt am Gerät.** Der Browser verkleinert und zeichnet neu (1600 und 480 Pixel, JPEG). Der Server prüft den Inhalt, begrenzt Größe und Maße und entfernt Ort, Kameradaten und Kommentare noch einmal selbst.
- **Privater Speicher in der EU** (R2, Jurisdiktion `eu`), ohne öffentliche Adresse.
- **Ausgeliefert wird über die Sitzung, nicht über signierte Links.** Der Server prüft bei jedem Abruf das Konto. Ein signierter Link ließe sich weitergeben und gälte auch nach dem Ausloggen noch eine Weile.
- **Grenze bei 8 GB,** unter der Gratis-Menge von 10 GB. Danach gibt es nur noch Vorlagen, bis wieder Platz ist.
- **Aufräumen in der Nacht:** Bilder, die 40 Tage lang nirgends verwendet werden, löscht der Server. So lange lässt sich etwas wiederherstellen.

## Folgen

- Neue Tabellen `bilder` und `speicher` (Migration 0022) und die Bindung `DATEIEN` in `wrangler.toml`.
- Wo ein Bild verwendet wird, steht `eigen:<Kennung>` statt einer Vorlage. Neue Stellen müssen in `VERWENDET` (`apps/api/src/bilder.ts`) stehen, sonst löscht das Aufräumen ihre Bilder.
- Seit 1.1.2027 auch für Abzeichen und Gruppen. Bei Gruppen steht in `symbol` ein Emoji, `motiv:<Aufnäher>` oder `eigen:<Kennung>`.
- Seit 28.12. auch in der Ideenkiste. PDFs und andere Anhänge haben eigene Regeln ([0029](0029-fotos-und-anhaenge.md)).
