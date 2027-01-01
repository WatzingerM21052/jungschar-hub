-- Google oder GitHub statt Passwort (Entscheidung 0041). Gespeichert ist nur die Kennnummer dort, kein Name und keine E-Mail.
CREATE TABLE anbieter_konten (
	anbieter TEXT NOT NULL CHECK (anbieter IN ('google', 'github')),
	kennung TEXT NOT NULL,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	erstellt INTEGER NOT NULL,
	verwendet INTEGER,
	PRIMARY KEY (anbieter, kennung),
	UNIQUE (zugang, anbieter)
) WITHOUT ROWID;
