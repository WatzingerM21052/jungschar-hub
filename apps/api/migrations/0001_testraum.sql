-- Testraum (Entscheidung 0005): Datensätze der Testversion als JSON.
-- `raum` trennt die Datenbestände, `stand` zählt je Raum jede Schreibanfrage hoch.
CREATE TABLE raeume (
	raum TEXT PRIMARY KEY,
	stand INTEGER NOT NULL DEFAULT 0,
	epoche INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE saetze (
	raum TEXT NOT NULL,
	sammlung TEXT NOT NULL,
	id TEXT NOT NULL,
	pos REAL NOT NULL,
	json TEXT NOT NULL CHECK (json_valid(json)),
	stand INTEGER NOT NULL,
	geloescht INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (raum, sammlung, id)
) WITHOUT ROWID;

CREATE INDEX saetze_stand ON saetze (raum, stand);
