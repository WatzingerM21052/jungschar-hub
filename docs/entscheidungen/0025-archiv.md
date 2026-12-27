# 0025: Archiv für echte Konten

Stand: 27.12.2026. Baut auf 0015 (dieselbe App), 0016 (Aktionen), 0019 (Infos), 0023 (Fundbüro) und 0024 (Galerie) auf.

## Entscheidung

- **Das Archiv hat keinen eigenen Speicher.** Es zeigt, was der Server dem Konto in den Bereichen ohnehin schickt: vergangene Aktionen, ältere und zurückgezogene Infos, alte Alben. Neu dazu kommen nur ausgetragene Fundstücke. So gelten überall dieselben Rechte.
- **Familien sehen nur Eigenes:** Aktionen, bei denen ihr Kind einen festen Platz hatte, Infos an ihre Gruppen und Fundstücke, die sie gemeldet hatten. Termine zeigt das Archiv vorerst nur Admin und Verantwortlichen, weil nur sie Termine vom Server laden.
- **Nichts im Fundbüro verschwindet von selbst.** Meldet sich jemand erst nach eineinhalb Jahren, soll die Leitung nachsehen können, ob das Stück noch da ist:
  - Was ein Jahr lang niemand gemeldet hat, wandert vom Fundbüro ins Archiv der Leitung und heißt dort „noch da“. Familien lesen im Fundbüro, dass sie nachfragen können.
  - Hat sich jemand gemeldet, bleibt es bis zur Übergabe im Fundbüro.
  - Ausgetragen wird als „abgeholt“ oder „weitergegeben“, etwa gespendet. Beides bleibt im Archiv.
- **Namen von Familien bleiben höchstens ein Jahr nach dem Austragen.** Danach löscht der Server die Meldungen, übrig bleibt nur der Gegenstand.
- Fehlt ein Bereich, weil der Server nicht antwortet, sagt die Seite das. „Noch nichts im Archiv“ steht nur da, wenn es stimmt.

## Folgen

- Neue Spalte `weitergegeben` in `fundstuecke` (Migration 0019). In `weg` steht weiter `abgeholt` für alles Ausgetragene, weil sich die erlaubten Werte einer Spalte nicht ohne Neuanlegen der Tabelle ändern lassen.
- Gelöschte Fundstücke und Alben kommen nicht ins Archiv, sie waren ein Versehen.
