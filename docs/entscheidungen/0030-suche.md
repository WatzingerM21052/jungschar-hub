# 0030: Suche im Kopf jeder Seite

Stand: 28.12.2026.

## Was sie findet

- **Alle:** Seiten, Termine, Aktionen, Infos und Elternbriefe, Alben, die eigenen Kinder und die Ideenkiste.
- **Leitung zusätzlich:** Kinder, Werkzeuge und Rezepte.
- **Nie mehr als sonst auch.** Die Suche fragt dieselben Listen, aus denen die Seiten bestehen, und zeigt nur Wege, die für das Konto offen sind.
- Von gleichnamigen Terminen steht nur der nächste da, je Block höchstens vier Treffer. Die Ideenkiste passt zu fast jedem Wort und reiht sich darum hinter Eigenes.

## Datenschutz

- **Das Suchwort bleibt am Gerät.** Gesucht wird in dem, was die App ohnehin geladen hat, der Server erfährt nichts davon.
- **Kinder im echten Konto** holt die Leitung erst beim Öffnen der Suche. Beim Schließen sind sie wieder weg, am Gerät gespeichert wird nichts.
- In der Adresse steht nur eine Kennung, nie ein Name.

## Bedienung

- Am PC ein Feld in der Mitte der Kopfleiste (Strg + K), am Handy eine Lupe neben der Glocke, die Suche füllt dann den Bildschirm.
- „Was möchtest du tun?“ im Leitungsraum bleibt. Beide Suchen teilen sich Regeln (`lib/suche/treffer.ts`) und Trefferliste (`SuchListe.svelte`).
- Führt ein Treffer auf die Seite, die schon offen ist, baut das Root-Layout sie neu auf (`lib/suche/oeffnen.svelte.ts`). Viele Seiten lesen ihr Ziel nur beim Aufbau aus der Adresse.
