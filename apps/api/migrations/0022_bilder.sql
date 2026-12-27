-- Eigene Bilder (Entscheidung 0028): Hier steht, was es gibt, die Dateien selbst liegen in R2.
CREATE TABLE bilder (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	-- Beide Größen zusammen. Zählt ab dem Reservieren, also schon vor dem Speichern.
	bytes INTEGER NOT NULL CHECK (bytes > 0),
	erstellt INTEGER NOT NULL,
	fertig INTEGER NOT NULL DEFAULT 0,
	-- Seit wann kein Inhalt das Bild mehr verwendet.
	frei_seit INTEGER
) WITHOUT ROWID;

CREATE INDEX bilder_von ON bilder (von);

-- Belegter Platz über alle Räume, damit nicht jedes Hochladen alle Zeilen zählt.
CREATE TABLE speicher (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	bytes INTEGER NOT NULL
);
INSERT INTO speicher (id, bytes) VALUES (1, 0);
