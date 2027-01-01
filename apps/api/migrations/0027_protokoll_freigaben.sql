-- Das Protokoll eines Kindes für einzelne Konten der Familie (Entscheidung 0027). Keine Zeile heißt: nicht freigegeben.
CREATE TABLE protokoll_freigaben (
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	am INTEGER NOT NULL,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	PRIMARY KEY (kind, zugang)
) WITHOUT ROWID;
CREATE INDEX protokoll_freigaben_zugang ON protokoll_freigaben (zugang);
CREATE INDEX protokoll_freigaben_von ON protokoll_freigaben (von);
