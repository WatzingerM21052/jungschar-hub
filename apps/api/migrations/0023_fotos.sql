-- Fotos in Alben, Foto-Zustimmung und Anhänge (Entscheidung 0029). Die Dateien selbst liegen in R2.

-- Alben noch einmal, jetzt auch mit der Stufe „Öffentlich“. Noch verweist nichts auf sie.
CREATE TABLE alben_neu (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	titel TEXT NOT NULL,
	tag TEXT NOT NULL,
	sichtbarkeit TEXT NOT NULL CHECK (sichtbarkeit IN ('teilnehmende', 'jungschar', 'oeffentlich')),
	-- Nur über die Aktion ist bekannt, wer dabei war.
	aktion TEXT,
	bild TEXT NOT NULL,
	erstellt INTEGER NOT NULL,
	-- Gelöscht: lässt sich zurücknehmen, darum bleibt die Zeile vorerst da.
	weg_am INTEGER,
	weg_von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	CHECK (sichtbarkeit <> 'teilnehmende' OR aktion IS NOT NULL)
) WITHOUT ROWID;
INSERT INTO alben_neu (id, raum, titel, tag, sichtbarkeit, aktion, bild, erstellt, weg_am, weg_von)
	SELECT id, raum, titel, tag, sichtbarkeit, aktion, bild, erstellt, weg_am, weg_von FROM alben;
DROP TABLE alben;
ALTER TABLE alben_neu RENAME TO alben;
CREATE INDEX alben_raum ON alben (raum, tag);
CREATE INDEX alben_weg_von ON alben (weg_von);

-- Schalter des Admins. Fehlt die Zeile, ist er aus.
CREATE TABLE schalter (
	raum TEXT NOT NULL,
	name TEXT NOT NULL,
	an INTEGER NOT NULL,
	PRIMARY KEY (raum, name)
) WITHOUT ROWID;

-- Je Kind eine Zeile für die Eltern und eine fürs eigene Konto. Keine Zeile heißt: noch nicht gewählt.
CREATE TABLE foto_zustimmungen (
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	seite TEXT NOT NULL CHECK (seite IN ('eltern', 'selbst')),
	zugestimmt INTEGER NOT NULL,
	anmerkung TEXT NOT NULL DEFAULT '',
	-- Welchem Text zugestimmt wurde.
	fassung TEXT NOT NULL,
	am INTEGER NOT NULL,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	-- 1: von der Leitung nach dem unterschriebenen Zettel eingetragen.
	papier INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (kind, seite)
) WITHOUT ROWID;
CREATE INDEX foto_zustimmungen_von ON foto_zustimmungen (von);

CREATE TABLE fotos (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	-- Ohne CASCADE: Zuerst müssen die Dateien weg, dann erst das Album.
	album TEXT NOT NULL REFERENCES alben (id),
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	bytes INTEGER NOT NULL CHECK (bytes > 0),
	breite INTEGER NOT NULL,
	hoehe INTEGER NOT NULL,
	text TEXT NOT NULL DEFAULT '',
	erstellt INTEGER NOT NULL,
	fertig INTEGER NOT NULL DEFAULT 0,
	frei_am INTEGER,
	frei_von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	weg_am INTEGER
) WITHOUT ROWID;
CREATE INDEX fotos_album ON fotos (album, erstellt);
CREATE INDEX fotos_von ON fotos (von);
CREATE INDEX fotos_frei_von ON fotos (frei_von);

-- Wer auf dem Foto einzeln zu erkennen ist. Absichtlich ohne Verweis auf `kinder`:
-- Gibt es das Kind nicht mehr, gilt auch keine Zustimmung, und das Foto bleibt verborgen.
CREATE TABLE foto_kinder (
	foto TEXT NOT NULL REFERENCES fotos (id) ON DELETE CASCADE,
	kind TEXT NOT NULL,
	PRIMARY KEY (foto, kind)
) WITHOUT ROWID;
CREATE INDEX foto_kinder_kind ON foto_kinder (kind);

CREATE TABLE anhaenge (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	-- Eine Sammlung der Ideenkiste oder `extras` (Dienste der Minis), `ziel` ist die Kennung darin.
	sammlung TEXT NOT NULL,
	ziel TEXT NOT NULL,
	name TEXT NOT NULL,
	typ TEXT NOT NULL CHECK (typ IN ('application/pdf', 'image/jpeg')),
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	bytes INTEGER NOT NULL CHECK (bytes > 0),
	erstellt INTEGER NOT NULL,
	fertig INTEGER NOT NULL DEFAULT 0,
	weg_am INTEGER,
	-- Seit wann es die Idee nicht mehr gibt.
	frei_seit INTEGER
) WITHOUT ROWID;
CREATE INDEX anhaenge_ziel ON anhaenge (raum, sammlung, ziel);
CREATE INDEX anhaenge_von ON anhaenge (von);
