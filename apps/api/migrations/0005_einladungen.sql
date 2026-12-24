-- Einladungen, Registrieren und Rollen (Entscheidung 0010). Zeiten in Millisekunden.
-- Nur Spalten und Tabellen dazu: `zugaenge` neu anzulegen würde Sitzungen und Passkeys mitlöschen.

-- Nur das Testkonto darf in den Testraum. Bis hierher gab es keine anderen Konten.
ALTER TABLE zugaenge ADD COLUMN testkonto INTEGER NOT NULL DEFAULT 0;
ALTER TABLE zugaenge ADD COLUMN name TEXT NOT NULL DEFAULT '';
UPDATE zugaenge SET testkonto = 1, name = 'Testkonto';
DROP INDEX zugaenge_raum;
CREATE UNIQUE INDEX zugaenge_testkonto ON zugaenge (raum) WHERE testkonto = 1;

-- Mit zweitem Faktor oder Passkey eingeloggt? Nur dann gelten Leitungsrechte.
ALTER TABLE sitzungen ADD COLUMN stark INTEGER NOT NULL DEFAULT 0;
UPDATE sitzungen SET stark = 1
WHERE zugang IN (SELECT zugang FROM zweite_faktoren WHERE aktiv_seit IS NOT NULL);

CREATE TABLE gruppen (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	name TEXT NOT NULL
) WITHOUT ROWID;

-- Ein Konto kann mehrere Rollen haben. `gruppe` ist leer, wenn die Rolle für alle Gruppen gilt.
CREATE TABLE rollen (
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	art TEXT NOT NULL CHECK (art IN ('admin', 'verantwortlich', 'gl', 'minis', 'eltern', 'jugend')),
	gruppe TEXT NOT NULL DEFAULT '',
	erstellt INTEGER NOT NULL,
	PRIMARY KEY (zugang, art, gruppe)
) WITHOUT ROWID;

INSERT INTO rollen (zugang, art, erstellt) SELECT id, 'admin', erstellt FROM zugaenge;

-- Vom Code liegt nur ein Prüfwert hier. `person`: gilt einmal. `gruppe`: führt nur zu einer Anfrage.
CREATE TABLE einladungen (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	pruefwert TEXT NOT NULL UNIQUE,
	art TEXT NOT NULL CHECK (art IN ('person', 'gruppe')),
	rolle TEXT NOT NULL DEFAULT '',
	gruppe TEXT NOT NULL DEFAULT '',
	fuer TEXT NOT NULL DEFAULT '',
	von TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	erstellt INTEGER NOT NULL,
	bis INTEGER NOT NULL,
	einloesung TEXT
) WITHOUT ROWID;

CREATE INDEX einladungen_von ON einladungen (von);

CREATE TABLE anfragen (
	id TEXT PRIMARY KEY,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	art TEXT NOT NULL CHECK (art IN ('eltern', 'jugend')),
	gruppe TEXT NOT NULL,
	erstellt INTEGER NOT NULL,
	UNIQUE (zugang, art, gruppe)
) WITHOUT ROWID;

CREATE INDEX anfragen_gruppe ON anfragen (gruppe);

-- Erfundene Gruppen der Testversion.
INSERT INTO gruppen (id, raum, name) VALUES
	('fuechse', 'testdaten', 'Füchse'),
	('wichtel', 'testdaten', 'Wichtel'),
	('adler', 'testdaten', 'Adler');
