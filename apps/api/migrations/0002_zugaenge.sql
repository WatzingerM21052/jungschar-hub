-- Zugänge zum Einloggen (Entscheidung 0007). Zeiten in Millisekunden.
CREATE TABLE zugaenge (
	id TEXT PRIMARY KEY,
	email TEXT NOT NULL UNIQUE,
	raum TEXT NOT NULL,
	salz TEXT NOT NULL,
	verfahren TEXT NOT NULL CHECK (json_valid(verfahren)),
	pruefwert TEXT NOT NULL,
	pfeffer INTEGER NOT NULL,
	erstellt INTEGER NOT NULL
);

-- Vorerst ein Zugang je Raum (Testkonto). Mit den Einladungen fällt dieser Index weg.
CREATE UNIQUE INDEX zugaenge_raum ON zugaenge (raum);

-- Vom Sitzungsschlüssel liegt nur die Prüfsumme hier, nie der Schlüssel selbst.
CREATE TABLE sitzungen (
	abdruck TEXT PRIMARY KEY,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	erstellt INTEGER NOT NULL,
	gesehen INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX sitzungen_zugang ON sitzungen (zugang);

-- `schluessel` ist ein HMAC: weder E-Mail noch IP-Adresse stehen hier.
CREATE TABLE fehlversuche (
	schluessel TEXT PRIMARY KEY,
	anzahl INTEGER NOT NULL,
	zuletzt INTEGER NOT NULL,
	frei_ab INTEGER NOT NULL,
	versuch TEXT NOT NULL
) WITHOUT ROWID;

CREATE INDEX fehlversuche_zuletzt ON fehlversuche (zuletzt);
