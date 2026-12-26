-- Wer ist bei welcher Aktion angemeldet (Entscheidung 0016)? Kinder stehen nie in der Aktion selbst.
-- Fester Platz oder Warteliste wird nicht gespeichert, sondern aus der Reihenfolge berechnet.
CREATE TABLE aktion_anmeldungen (
	raum TEXT NOT NULL,
	aktion TEXT NOT NULL,
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	zugang TEXT NOT NULL,
	am INTEGER NOT NULL,
	PRIMARY KEY (raum, aktion, kind)
) WITHOUT ROWID;

CREATE INDEX aktion_anmeldungen_kind ON aktion_anmeldungen (kind);

-- Zu welcher Aktion gehört der Eintrag im Protokoll? Leer: zu keiner.
ALTER TABLE zugriffe ADD COLUMN aktion_id TEXT NOT NULL DEFAULT '';
