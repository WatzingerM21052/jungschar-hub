-- Galerie (Entscheidung 0024): Alben, vorerst ohne Fotos. Wer ein Album sieht, prüft jede Abfrage.
CREATE TABLE alben (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	titel TEXT NOT NULL,
	tag TEXT NOT NULL,
	-- „Öffentlich“ gibt es am Server erst mit echten Fotos.
	sichtbarkeit TEXT NOT NULL CHECK (sichtbarkeit IN ('teilnehmende', 'jungschar')),
	-- Nur über die Aktion ist bekannt, wer dabei war.
	aktion TEXT,
	bild TEXT NOT NULL,
	erstellt INTEGER NOT NULL,
	-- Gelöscht: lässt sich zurücknehmen, darum bleibt die Zeile vorerst da.
	weg_am INTEGER,
	weg_von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	CHECK (sichtbarkeit <> 'teilnehmende' OR aktion IS NOT NULL)
) WITHOUT ROWID;

CREATE INDEX alben_raum ON alben (raum, tag);
CREATE INDEX alben_weg_von ON alben (weg_von);
