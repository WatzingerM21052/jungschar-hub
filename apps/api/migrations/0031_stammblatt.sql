-- Stammblatt (Entscheidung 0040): Erlaubnisse und Abholung von der Familie, Hinweis von der Leitung. Verschlüsselt wie die Notfallkarte.
CREATE TABLE stammblaetter (
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	teil TEXT NOT NULL CHECK (teil IN ('familie', 'hinweis')),
	inhalt TEXT NOT NULL,
	pfeffer INTEGER NOT NULL,
	stand INTEGER NOT NULL,
	am INTEGER NOT NULL,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	PRIMARY KEY (kind, teil)
) WITHOUT ROWID;
CREATE INDEX stammblaetter_von ON stammblaetter (von);
