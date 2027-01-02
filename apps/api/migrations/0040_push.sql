-- Nachrichten aufs Handy (Entscheidung 0055).
CREATE TABLE push_geraete (
	adresse TEXT PRIMARY KEY,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	sitzung TEXT NOT NULL UNIQUE,
	stark INTEGER NOT NULL,
	fehler INTEGER NOT NULL DEFAULT 0,
	erstellt INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX push_geraete_zugang ON push_geraete (zugang);

-- Wer ausloggt, bekommt nichts mehr. Läuft die Sitzung nur ab (14 Tage ohne Besuch, höchstens 90), kommen Absagen weiter an.
CREATE TRIGGER push_bis_ausloggen AFTER DELETE ON sitzungen
WHEN OLD.gesehen > (unixepoch() - 14 * 86400) * 1000 AND OLD.erstellt > (unixepoch() - 90 * 86400) * 1000
BEGIN
	DELETE FROM push_geraete WHERE sitzung = OLD.abdruck;
END;

-- Nur was vom Standard abweicht (src/pushWahl.ts).
CREATE TABLE push_wahl (
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	thema TEXT NOT NULL,
	an INTEGER NOT NULL,
	PRIMARY KEY (zugang, thema)
) WITHOUT ROWID;

-- So kennen die Familien einen Termin. Weicht der Kalender ab, gibt es etwas zu melden.
CREATE TABLE push_stand (
	id TEXT PRIMARY KEY,
	start TEXT NOT NULL,
	ort TEXT NOT NULL,
	abgesagt INTEGER NOT NULL
) WITHOUT ROWID;

-- `ab` und `bis` sind Zeiten in Österreich wie im Kalender.
CREATE TABLE push_meldungen (
	nr INTEGER PRIMARY KEY,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	schluessel TEXT NOT NULL,
	titel TEXT NOT NULL,
	text TEXT NOT NULL,
	weg TEXT NOT NULL,
	ab TEXT NOT NULL,
	bis TEXT NOT NULL,
	UNIQUE (zugang, schluessel)
);

CREATE TABLE push_zustellung (
	nr INTEGER NOT NULL REFERENCES push_meldungen (nr) ON DELETE CASCADE,
	adresse TEXT NOT NULL REFERENCES push_geraete (adresse) ON DELETE CASCADE,
	gezeigt INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (nr, adresse)
) WITHOUT ROWID;
CREATE INDEX push_zustellung_adresse ON push_zustellung (adresse);

-- Ausweis je Push-Dienst. Apple will nicht öfter als einmal je Stunde einen neuen.
CREATE TABLE push_ausweis (
	ziel TEXT PRIMARY KEY,
	wert TEXT NOT NULL,
	bis INTEGER NOT NULL
) WITHOUT ROWID;

-- An welchem Tag die Dienste von morgen schon gemeldet sind.
CREATE TABLE push_tage (tag TEXT PRIMARY KEY) WITHOUT ROWID;
