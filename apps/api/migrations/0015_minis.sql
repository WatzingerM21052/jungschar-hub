-- Minis-Dienstplan (Entscheidung 0020). Welche Gruppe sind die Minis? Höchstens eine je Raum.
ALTER TABLE gruppen ADD COLUMN minis INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX gruppen_minis ON gruppen (raum) WHERE minis = 1;

-- Ein Zähler für den ganzen Bereich: Wer mit einem alten Stand speichert, muss zuerst neu laden.
CREATE TABLE minis_stand (
	raum TEXT PRIMARY KEY,
	stand INTEGER NOT NULL
) WITHOUT ROWID;

-- Alles ohne Kinder: Wochen, Ausgaben, Texte. `tag` ist der letzte Tag, für den es gilt (leer: unbegrenzt).
CREATE TABLE minis_saetze (
	raum TEXT NOT NULL,
	sammlung TEXT NOT NULL,
	id TEXT NOT NULL,
	tag TEXT NOT NULL DEFAULT '',
	json TEXT NOT NULL,
	PRIMARY KEY (raum, sammlung, id)
) WITHOUT ROWID;

-- Je Kind und Sache eine Zeile, damit beim Löschen eines Kindes nichts übrig bleibt.
CREATE TABLE minis_kind (
	raum TEXT NOT NULL,
	sammlung TEXT NOT NULL,
	id TEXT NOT NULL,
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	pos INTEGER NOT NULL DEFAULT 0,
	tag TEXT NOT NULL DEFAULT '',
	json TEXT NOT NULL DEFAULT '{}',
	PRIMARY KEY (raum, sammlung, id, kind)
) WITHOUT ROWID;

CREATE INDEX minis_kind_kind ON minis_kind (kind);

-- Wer springt für wen ein? Fällt der Ersatz weg, braucht der Dienst wieder jemanden.
CREATE TABLE minis_vertretungen (
	raum TEXT NOT NULL,
	id TEXT NOT NULL,
	woche TEXT NOT NULL,
	termin TEXT NOT NULL,
	tag TEXT NOT NULL,
	von TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	uebernimmt TEXT REFERENCES kinder (id) ON DELETE SET NULL,
	bestaetigt INTEGER NOT NULL DEFAULT 0,
	automatisch INTEGER NOT NULL DEFAULT 0,
	PRIMARY KEY (raum, id),
	UNIQUE (raum, woche, termin, von)
) WITHOUT ROWID;

CREATE INDEX minis_vertretungen_von ON minis_vertretungen (von);
CREATE INDEX minis_vertretungen_uebernimmt ON minis_vertretungen (uebernimmt);
