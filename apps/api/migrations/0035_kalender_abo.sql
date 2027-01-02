-- Kalender-Abo (Entscheidung 0048): höchstens ein Link je Konto. Der Link selbst steht nirgends, nur sein Abdruck.
CREATE TABLE kalender_abos (
	zugang TEXT PRIMARY KEY REFERENCES zugaenge (id) ON DELETE CASCADE,
	salz TEXT NOT NULL,
	abdruck TEXT NOT NULL UNIQUE,
	-- Mit Passkey oder Code erstellt: Nur dann gelten im Abo Leitungsrechte.
	stark INTEGER NOT NULL CHECK (stark IN (0, 1)),
	erstellt INTEGER NOT NULL,
	abgerufen INTEGER
) WITHOUT ROWID;
