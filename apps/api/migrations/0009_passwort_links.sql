-- Link zum Neusetzen eines vergessenen Passworts (Entscheidung 0012). Je Konto höchstens einer,
-- vom Schlüssel liegt nur ein Prüfwert hier. Zeiten in Millisekunden.
CREATE TABLE passwort_links (
	zugang TEXT PRIMARY KEY REFERENCES zugaenge (id) ON DELETE CASCADE,
	pruefwert TEXT NOT NULL UNIQUE,
	von TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	bis INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX passwort_links_von ON passwort_links (von);

-- Wer für wen einen Link erstellt hat und wann er verwendet wurde.
CREATE TABLE konto_protokoll (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	aktion TEXT NOT NULL CHECK (aktion IN ('link-erstellt', 'link-verwendet')),
	am INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX konto_protokoll_zugang ON konto_protokoll (zugang, am);
CREATE INDEX konto_protokoll_von ON konto_protokoll (von);
