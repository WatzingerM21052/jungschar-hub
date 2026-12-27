-- Feedback & Kontakt (Entscheidung 0026): Jedes Konto kann schreiben, lesen nur Admin und Verantwortliche.
CREATE TABLE rueckmeldungen (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	art TEXT NOT NULL CHECK (art IN ('feedback', 'fehler', 'kontakt')),
	betreff TEXT NOT NULL,
	nachricht TEXT NOT NULL,
	-- Nur bei Fehlern und nur auf Wunsch. Die Seite steht als Muster da, nie mit Kennungen.
	seite TEXT,
	geraet TEXT,
	am INTEGER NOT NULL,
	erledigt_am INTEGER,
	erledigt_von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL
) WITHOUT ROWID;

CREATE INDEX rueckmeldungen_raum ON rueckmeldungen (raum, erledigt_am, am);
CREATE INDEX rueckmeldungen_zugang ON rueckmeldungen (zugang, am);
CREATE INDEX rueckmeldungen_erledigt_von ON rueckmeldungen (erledigt_von);
