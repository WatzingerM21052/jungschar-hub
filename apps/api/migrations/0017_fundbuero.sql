-- Fundbüro (Entscheidung 0023): Alle Konten sehen die Fundstücke, eintragen darf nur die Leitung.
CREATE TABLE fundstuecke (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	was TEXT NOT NULL,
	beschreibung TEXT NOT NULL,
	wo TEXT NOT NULL,
	gefunden TEXT NOT NULL,
	bild TEXT,
	erstellt INTEGER NOT NULL,
	-- Ausgetragen oder gelöscht: Beides lässt sich zurücknehmen, darum bleibt die Zeile vorerst da.
	weg TEXT CHECK (weg IN ('abgeholt', 'geloescht')),
	weg_am INTEGER,
	weg_von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL
) WITHOUT ROWID;

CREATE INDEX fundstuecke_raum ON fundstuecke (raum, erstellt);
CREATE INDEX fundstuecke_weg_von ON fundstuecke (weg_von);

-- „Das gehört uns!“: mehrere Konten können sich melden. Wer es war, sieht nur die Leitung.
CREATE TABLE fund_meldungen (
	fund TEXT NOT NULL REFERENCES fundstuecke (id) ON DELETE CASCADE,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	am INTEGER NOT NULL,
	PRIMARY KEY (fund, zugang)
) WITHOUT ROWID;

CREATE INDEX fund_meldungen_zugang ON fund_meldungen (zugang);
