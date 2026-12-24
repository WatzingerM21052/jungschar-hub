-- Passkeys (Entscheidung 0009). Gespeichert ist nur der öffentliche Schlüssel. Zeiten in Millisekunden.
CREATE TABLE passkeys (
	id TEXT PRIMARY KEY,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	schluessel TEXT NOT NULL,
	zaehler INTEGER NOT NULL,
	wege TEXT NOT NULL CHECK (json_valid(wege)),
	name TEXT NOT NULL,
	erstellt INTEGER NOT NULL,
	verwendet INTEGER
) WITHOUT ROWID;

CREATE INDEX passkeys_zugang ON passkeys (zugang);

-- Eingelöste Aufgaben, damit keine Antwort zweimal gilt. Nach dem Ablauf gelöscht.
CREATE TABLE verbrauchte_aufgaben (
	abdruck TEXT PRIMARY KEY,
	bis INTEGER NOT NULL
) WITHOUT ROWID;
