-- Anwesenheit in Gruppenstunden und vergebene Abzeichen (Entscheidung 0018).
-- Eine Zeile hier heißt: Diese Stunde ist eingetragen, auch wenn niemand da war.
CREATE TABLE anwesenheit_listen (
	raum TEXT NOT NULL,
	termin TEXT NOT NULL,
	zugang TEXT NOT NULL,
	am INTEGER NOT NULL,
	PRIMARY KEY (raum, termin)
) WITHOUT ROWID;

CREATE TABLE anwesenheit (
	raum TEXT NOT NULL,
	termin TEXT NOT NULL,
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	zugang TEXT NOT NULL,
	am INTEGER NOT NULL,
	PRIMARY KEY (raum, termin, kind)
) WITHOUT ROWID;

CREATE INDEX anwesenheit_kind ON anwesenheit (kind);

-- Einmal je Erlebnis: Am selben Tag bekommt es niemand doppelt, an einem anderen schon.
CREATE TABLE abzeichen_vergaben (
	raum TEXT NOT NULL,
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	abzeichen TEXT NOT NULL,
	datum TEXT NOT NULL,
	zugang TEXT NOT NULL,
	am INTEGER NOT NULL,
	PRIMARY KEY (kind, abzeichen, datum)
) WITHOUT ROWID;
