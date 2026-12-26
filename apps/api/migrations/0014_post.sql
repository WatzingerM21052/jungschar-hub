-- Verschickte Elternbriefe und Infos (Entscheidung 0019). Entwürfe sind Inhalte und stehen in `saetze`.
CREATE TABLE post (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	art TEXT NOT NULL CHECK (art IN ('info', 'brief')),
	titel TEXT NOT NULL,
	-- Beim Verschicken eingefroren, danach nie geändert.
	inhalt TEXT NOT NULL,
	zugang TEXT NOT NULL,
	von TEXT NOT NULL,
	am INTEGER NOT NULL,
	zurueck_am INTEGER,
	zurueck_von TEXT
) WITHOUT ROWID;

CREATE INDEX post_raum ON post (raum, am);

CREATE TABLE post_gruppen (
	post TEXT NOT NULL REFERENCES post (id) ON DELETE CASCADE,
	gruppe TEXT NOT NULL REFERENCES gruppen (id) ON DELETE CASCADE,
	PRIMARY KEY (post, gruppe)
) WITHOUT ROWID;

CREATE INDEX post_gruppen_gruppe ON post_gruppen (gruppe);

-- Wer hat auf „Gelesen“ getippt?
CREATE TABLE post_gelesen (
	post TEXT NOT NULL REFERENCES post (id) ON DELETE CASCADE,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	am INTEGER NOT NULL,
	PRIMARY KEY (post, zugang)
) WITHOUT ROWID;

-- Kommt die Familie zum Elternabend? Je Konto eine Antwort, in der App oder von der Leitung vom Papier.
CREATE TABLE zusagen (
	raum TEXT NOT NULL,
	abend TEXT NOT NULL,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	antwort TEXT NOT NULL CHECK (antwort IN ('ja', 'nein')),
	herkunft TEXT NOT NULL CHECK (herkunft IN ('app', 'papier')),
	am INTEGER NOT NULL,
	PRIMARY KEY (raum, abend, zugang)
) WITHOUT ROWID;
