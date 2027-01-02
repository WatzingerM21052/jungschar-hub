-- Wer bringt was zu einer Aktion mit (Entscheidung 0049)? Was gebraucht wird, steht an der Aktion.
-- Hängt an der Anmeldung: Wer sich abmeldet, bringt auch nichts mehr mit.
CREATE TABLE aktion_beitraege (
	raum TEXT NOT NULL,
	aktion TEXT NOT NULL,
	ding TEXT NOT NULL,
	kind TEXT NOT NULL,
	menge INTEGER NOT NULL CHECK (menge > 0),
	zugang TEXT NOT NULL,
	am INTEGER NOT NULL,
	PRIMARY KEY (raum, aktion, ding, kind),
	FOREIGN KEY (raum, aktion, kind) REFERENCES aktion_anmeldungen (raum, aktion, kind) ON DELETE CASCADE
) WITHOUT ROWID;
CREATE INDEX aktion_beitraege_anmeldung ON aktion_beitraege (raum, aktion, kind);
