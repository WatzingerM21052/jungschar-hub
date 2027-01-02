-- Verschlüsselte Sicherung jede Nacht (Entscheidung 0054). Die Dateien liegen in R2, hier steht nur der Stand.
CREATE TABLE sicherungen (
	id TEXT PRIMARY KEY,
	tag TEXT NOT NULL UNIQUE,
	-- Wo es weitergeht: Tabelle und letzter Schlüssel als JSON.
	tabelle TEXT NOT NULL DEFAULT '',
	ab TEXT,
	teile INTEGER NOT NULL DEFAULT 0,
	zeilen INTEGER NOT NULL DEFAULT 0,
	bytes INTEGER NOT NULL DEFAULT 0,
	begonnen INTEGER NOT NULL,
	fertig INTEGER
) WITHOUT ROWID;

-- So viele Tage bleibt eine Sicherung. Kein Eintrag heißt: Standard.
CREATE TABLE sicherung_dauer (
	einzig INTEGER PRIMARY KEY CHECK (einzig = 1),
	tage INTEGER NOT NULL CHECK (tage BETWEEN 7 AND 30)
) WITHOUT ROWID;

-- Was endgültig gelöscht wurde, nur die Kennung: Es darf aus einer Sicherung nicht zurückkommen.
CREATE TABLE geloescht_merker (
	art TEXT NOT NULL CHECK (art IN ('kinder', 'zugaenge')),
	id TEXT NOT NULL,
	am INTEGER NOT NULL,
	PRIMARY KEY (art, id)
) WITHOUT ROWID;

CREATE TRIGGER kind_geloescht_merken AFTER DELETE ON kinder
BEGIN
	INSERT OR REPLACE INTO geloescht_merker (art, id, am) VALUES ('kinder', OLD.id, unixepoch() * 1000);
END;

CREATE TRIGGER zugang_geloescht_merken AFTER DELETE ON zugaenge
BEGIN
	INSERT OR REPLACE INTO geloescht_merker (art, id, am) VALUES ('zugaenge', OLD.id, unixepoch() * 1000);
END;
