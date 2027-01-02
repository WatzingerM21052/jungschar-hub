-- Kurze Umfragen der Leitung an Familien (Entscheidung 0052).
CREATE TABLE umfragen (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	frage TEXT NOT NULL,
	-- [{ id, text }]
	antworten TEXT NOT NULL,
	mehrfach INTEGER NOT NULL DEFAULT 0,
	-- Letzter Tag, an dem abgestimmt werden kann (JJJJ-MM-TT).
	bis TEXT NOT NULL,
	zugang TEXT NOT NULL,
	von TEXT NOT NULL,
	am INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX umfragen_raum ON umfragen (raum, bis);

CREATE TABLE umfrage_gruppen (
	umfrage TEXT NOT NULL REFERENCES umfragen (id) ON DELETE CASCADE,
	gruppe TEXT NOT NULL REFERENCES gruppen (id) ON DELETE CASCADE,
	PRIMARY KEY (umfrage, gruppe)
) WITHOUT ROWID;
CREATE INDEX umfrage_gruppen_gruppe ON umfrage_gruppen (gruppe);

-- Je Konto eine Stimme (bei `mehrfach` mehrere Antworten). Wer wie gestimmt hat, zeigt die App niemandem.
CREATE TABLE umfrage_stimmen (
	umfrage TEXT NOT NULL REFERENCES umfragen (id) ON DELETE CASCADE,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	antwort TEXT NOT NULL,
	PRIMARY KEY (umfrage, zugang, antwort)
) WITHOUT ROWID;
CREATE INDEX umfrage_stimmen_zugang ON umfrage_stimmen (zugang);
