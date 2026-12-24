-- Gruppen und Kinder mit eigenen Rechten (Entscheidung 0011). Zeiten in Millisekunden, Tage als JJJJ-MM-TT.
ALTER TABLE gruppen ADD COLUMN symbol TEXT NOT NULL DEFAULT '';
ALTER TABLE gruppen ADD COLUMN alter_von INTEGER NOT NULL DEFAULT 0;
ALTER TABLE gruppen ADD COLUMN alter_bis INTEGER NOT NULL DEFAULT 18;
ALTER TABLE gruppen ADD COLUMN stand INTEGER NOT NULL DEFAULT 1;

CREATE TABLE kinder (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	vorname TEXT NOT NULL,
	nachname TEXT NOT NULL,
	rufname TEXT NOT NULL DEFAULT '',
	geburtsdatum TEXT,
	tshirt TEXT NOT NULL DEFAULT '',
	status TEXT NOT NULL DEFAULT 'aktiv' CHECK (status IN ('aktiv', 'gesperrt')),
	erstellt INTEGER NOT NULL,
	stand INTEGER NOT NULL DEFAULT 1
) WITHOUT ROWID;

CREATE INDEX kinder_raum ON kinder (raum, id);

CREATE TABLE kind_gruppen (
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	gruppe TEXT NOT NULL REFERENCES gruppen (id),
	PRIMARY KEY (kind, gruppe)
) WITHOUT ROWID;

CREATE INDEX kind_gruppen_gruppe ON kind_gruppen (gruppe);

-- Nur diese Verknüpfung gibt einer Familie Zugriff, nie eine Rolle oder ein Name.
CREATE TABLE kind_konten (
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	art TEXT NOT NULL CHECK (art IN ('eltern', 'selbst')),
	erstellt INTEGER NOT NULL,
	PRIMARY KEY (kind, zugang)
) WITHOUT ROWID;

CREATE INDEX kind_konten_zugang ON kind_konten (zugang);
CREATE UNIQUE INDEX kind_konten_selbst ON kind_konten (kind) WHERE art = 'selbst';

-- Gesundheitsdaten: verschlüsselt, getrennt von den Stammdaten, nur mit Einwilligung.
CREATE TABLE notfallkarten (
	kind TEXT PRIMARY KEY REFERENCES kinder (id) ON DELETE CASCADE,
	inhalt TEXT NOT NULL,
	pfeffer INTEGER NOT NULL,
	einwilligung_am INTEGER NOT NULL,
	einwilligung_von TEXT NOT NULL,
	stand INTEGER NOT NULL
) WITHOUT ROWID;

-- Wer hat wann was getan? Nie Inhalte. Ohne Fremdschlüssel: Der Eintrag überlebt Konto und Kind.
CREATE TABLE zugriffe (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	zugang TEXT NOT NULL,
	aktion TEXT NOT NULL,
	kind TEXT NOT NULL,
	am INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX zugriffe_kind ON zugriffe (raum, kind, am);

-- Einladung für ein bestimmtes Kind.
ALTER TABLE einladungen ADD COLUMN kind TEXT REFERENCES kinder (id) ON DELETE CASCADE;

-- Eine Anfrage je Kind statt je Gruppe: Geschwister sind oft in derselben Gruppe.
CREATE TABLE anfragen_neu (
	id TEXT PRIMARY KEY,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	art TEXT NOT NULL CHECK (art IN ('eltern', 'jugend')),
	gruppe TEXT NOT NULL,
	vorname TEXT NOT NULL DEFAULT '',
	nachname TEXT NOT NULL DEFAULT '',
	erstellt INTEGER NOT NULL,
	UNIQUE (zugang, art, gruppe, vorname, nachname)
) WITHOUT ROWID;

INSERT INTO anfragen_neu (id, zugang, art, gruppe, erstellt)
SELECT id, zugang, art, gruppe, erstellt FROM anfragen;
DROP TABLE anfragen;
ALTER TABLE anfragen_neu RENAME TO anfragen;
CREATE INDEX anfragen_gruppe ON anfragen (gruppe);
