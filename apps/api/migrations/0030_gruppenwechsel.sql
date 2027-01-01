-- Vorgeschlagene Gruppenwechsel (Entscheidung 0039). Je Kind höchstens einer.
CREATE TABLE gruppen_wechsel (
	id TEXT PRIMARY KEY,
	kind TEXT NOT NULL UNIQUE,
	von TEXT NOT NULL,
	nach TEXT NOT NULL REFERENCES gruppen (id) ON DELETE CASCADE,
	am INTEGER NOT NULL,
	vorgeschlagen_von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	-- Verlässt das Kind die alte Gruppe, egal auf welchem Weg, ist der Vorschlag erledigt.
	FOREIGN KEY (kind, von) REFERENCES kind_gruppen (kind, gruppe) ON DELETE CASCADE
) WITHOUT ROWID;
CREATE INDEX gruppen_wechsel_nach ON gruppen_wechsel (nach);
CREATE INDEX gruppen_wechsel_wer ON gruppen_wechsel (vorgeschlagen_von);

CREATE TRIGGER gruppen_wechsel_bis_austritt AFTER UPDATE OF status, weg_am ON kinder
WHEN NEW.status <> 'aktiv' OR NEW.weg_am IS NOT NULL
BEGIN
	DELETE FROM gruppen_wechsel WHERE kind = NEW.id;
END;
