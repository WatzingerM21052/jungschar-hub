-- Einzelne Rechte einer Gruppenleitung wegnehmen (Entscheidung 0035). Kein Eintrag heißt: alles erlaubt.
CREATE TABLE entzogene_rechte (
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	recht TEXT NOT NULL CHECK (recht IN ('aufnehmen', 'stammblatt', 'abzeichen', 'anwesenheit',
		'wechsel', 'herausnehmen', 'gruppe-bearbeiten', 'planen')),
	PRIMARY KEY (zugang, recht)
) WITHOUT ROWID;

-- Das Protokoll kennt eine Aktion mehr. Dafür muss die Tabelle neu angelegt werden.
CREATE TABLE konto_protokoll_neu (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	aktion TEXT NOT NULL CHECK (aktion IN ('link-erstellt', 'link-verwendet', 'admin-gegeben', 'admin-entzogen',
		'rollen-geaendert', 'rechte-geaendert', 'ursprung-hinzugefuegt', 'ursprung-weitergegeben', 'ursprung-abgegeben')),
	am INTEGER NOT NULL
) WITHOUT ROWID;

INSERT INTO konto_protokoll_neu SELECT id, raum, zugang, von, aktion, am FROM konto_protokoll;
DROP TABLE konto_protokoll;
ALTER TABLE konto_protokoll_neu RENAME TO konto_protokoll;
CREATE INDEX konto_protokoll_zugang ON konto_protokoll (zugang, am);
CREATE INDEX konto_protokoll_von ON konto_protokoll (von);
CREATE INDEX konto_protokoll_am ON konto_protokoll (raum, am, id);
