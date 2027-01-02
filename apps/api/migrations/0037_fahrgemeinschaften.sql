-- Fahrgemeinschaften bei Aktionen (Entscheidung 0050). Name, Ort und Telefon stehen verschlüsselt in `inhalt`.
-- Hängt an der Anmeldung: Wer sich abmeldet, steht auch hier nicht mehr.
CREATE TABLE aktion_fahrten (
	raum TEXT NOT NULL,
	aktion TEXT NOT NULL,
	kind TEXT NOT NULL,
	art TEXT NOT NULL CHECK (art IN ('biete', 'suche')),
	plaetze INTEGER NOT NULL CHECK (plaetze BETWEEN 1 AND 8),
	inhalt TEXT NOT NULL,
	pfeffer INTEGER NOT NULL,
	zugang TEXT NOT NULL,
	am INTEGER NOT NULL,
	PRIMARY KEY (raum, aktion, kind),
	FOREIGN KEY (raum, aktion, kind) REFERENCES aktion_anmeldungen (raum, aktion, kind) ON DELETE CASCADE
) WITHOUT ROWID;
