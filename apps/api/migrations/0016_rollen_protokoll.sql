-- Rollen bestehender Konten ändern (Entscheidung 0010): Auch das steht im Protokoll.
CREATE TABLE konto_protokoll_neu (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	aktion TEXT NOT NULL CHECK (aktion IN ('link-erstellt', 'link-verwendet', 'admin-gegeben', 'admin-entzogen', 'rollen-geaendert')),
	am INTEGER NOT NULL
) WITHOUT ROWID;

INSERT INTO konto_protokoll_neu SELECT id, raum, zugang, von, aktion, am FROM konto_protokoll;
DROP TABLE konto_protokoll;
ALTER TABLE konto_protokoll_neu RENAME TO konto_protokoll;
CREATE INDEX konto_protokoll_zugang ON konto_protokoll (zugang, am);
CREATE INDEX konto_protokoll_von ON konto_protokoll (von);
