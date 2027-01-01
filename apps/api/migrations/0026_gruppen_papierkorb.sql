-- Gelöschte Gruppen bis `weg_bis` (Entscheidung 0034). Die Zeile in `gruppen` ist weg, hier steht alles zum Zurückholen.
CREATE TABLE gruppen_papierkorb (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	name TEXT NOT NULL,
	symbol TEXT NOT NULL,
	alter_von INTEGER NOT NULL,
	alter_bis INTEGER NOT NULL,
	minis INTEGER NOT NULL,
	stand INTEGER NOT NULL,
	-- Nur Kennungen, nie Namen: kinder, leitung, post, ziel, neu (kamen in `ziel` dazu), weg (wurden „nicht mehr dabei“).
	zurueck TEXT NOT NULL,
	weg_am INTEGER NOT NULL,
	weg_bis INTEGER NOT NULL,
	weg_von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL
) WITHOUT ROWID;
CREATE INDEX gruppen_papierkorb_bis ON gruppen_papierkorb (weg_bis);
CREATE INDEX gruppen_papierkorb_von ON gruppen_papierkorb (weg_von);
