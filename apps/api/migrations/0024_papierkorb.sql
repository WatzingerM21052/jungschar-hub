-- Papierkorb (Entscheidung 0034). Ein gelöschtes Kind behält seine Zeile bis `weg_bis`, danach geht alles mit.
ALTER TABLE kinder ADD COLUMN weg_am INTEGER;
ALTER TABLE kinder ADD COLUMN weg_bis INTEGER;
ALTER TABLE kinder ADD COLUMN weg_von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL;
ALTER TABLE kinder ADD COLUMN weg_grund TEXT CHECK (weg_grund IN ('leitung', 'familie'));
-- So kommt es beim Wiederherstellen zurück.
ALTER TABLE kinder ADD COLUMN weg_status TEXT;
CREATE INDEX kinder_weg ON kinder (weg_bis) WHERE weg_bis IS NOT NULL;
CREATE INDEX kinder_weg_von ON kinder (weg_von) WHERE weg_von IS NOT NULL;

-- Eigene Fristen in Tagen. Keine Zeile heißt: Es gilt der Standard aus `verwaltung/loeschen.ts`.
CREATE TABLE fristen (
	raum TEXT NOT NULL,
	grund TEXT NOT NULL CHECK (grund IN ('leitung', 'familie')),
	tage INTEGER NOT NULL CHECK (tage >= 0),
	PRIMARY KEY (raum, grund)
) WITHOUT ROWID;

-- Die Familie verlangt die Löschung. Mit `antwort` ist der Antrag abgelehnt, sonst offen.
CREATE TABLE loeschantraege (
	kind TEXT PRIMARY KEY REFERENCES kinder (id) ON DELETE CASCADE,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	am INTEGER NOT NULL,
	antwort TEXT,
	antwort_am INTEGER
) WITHOUT ROWID;
CREATE INDEX loeschantraege_von ON loeschantraege (von);
