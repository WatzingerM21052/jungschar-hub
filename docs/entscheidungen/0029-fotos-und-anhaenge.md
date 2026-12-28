# 0029: Fotos in Alben und Anhänge

Stand: 28.12.2026. Baut auf 0024 (Galerie) und 0028 (eigene Bilder) auf.

## Fotos

- **Ein Schalter des Admins** („Fotos in Alben“, unter „Verwaltung“ → ⋯) steht am Anfang auf aus. Dann lädt niemand Fotos hoch, und außer der Leitung sieht niemand welche. So ist alles fertig, bevor das Datenschutzreferat zugestimmt hat, und danach reicht ein Handgriff.
- **Jedes Foto wird freigegeben,** bevor Familien es sehen. Eigene Fotos gibt eine andere Leitung frei, Admins geben auch eigene allein frei, weil sie ohnehin verantwortlich sind.
- **Eine Foto-Zustimmung je Kind** mit freiwilliger Anmerkung. Unter 14 zählen die Eltern, von 14 bis 17 mit eigenem Konto beide, ab 18 das Mitglied. Ohne verbundene Eltern trägt die Leitung ein, was auf dem unterschriebenen Zettel steht. Sobald ein Elternteil verbunden ist, entscheidet nur mehr die Familie.
- **Die Leitung markiert, wer einzeln zu erkennen ist.** Fehlt für ein markiertes Kind die Zustimmung, sieht nur die Leitung das Foto. Auf Gruppenfotos muss niemand markiert werden. Es gibt keine Gesichtserkennung.
- **Geprüft wird bei jedem Abruf,** auch beim einzelnen Bild. Ein Widerruf wirkt also sofort.
- **„Öffentlich“** zeigt ein Album unter `/alben` auch ohne Konto. Dort gelten dieselben Regeln: Schalter, Freigabe, Zustimmung. Heraus kommen nur Titel, Datum, Bilder und Bildunterschriften. Suchmaschinen sind ausgesperrt.
- Der Browser verkleinert vor dem Hochladen, der Server entfernt Ort und Kameradaten. Der Dateiname wird nicht gespeichert. Höchstens 500 Fotos je Album.

## Anhänge

- **Für Spiele, Gruppenstunden, Spielgeschichten und Extra-Dienste der Minis.** Eigene Dateien oder eine Vorlage der App (Punkteliste, Laufzettel, Gruppeneinteilung, Materialliste, Ablaufplan).
- Der Server prüft den Inhalt, nicht die Endung, und liefert Anhänge immer als Download aus, nie zum Anzeigen im Browser.

## Beides

- **Ein gemeinsamer Dialog** mit Liste vor dem Hochladen: Vorschau, Name, Größe, Entfernen und Fortschritt je Datei.
- Die Grenze von 8 GB aus 0028 gilt für alles zusammen. Gelöschtes lässt sich 30 Tage zurückholen, danach verschwinden auch die Dateien.

## Folgen

- Migration 0023: `schalter`, `foto_zustimmungen`, `fotos`, `foto_kinder`, `anhaenge`; `alben` nimmt „Öffentlich“ an.
- Noch nicht dabei: Videos und das „Foto zum Erkennen“ in der Anwesenheit.
