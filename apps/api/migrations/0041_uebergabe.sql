-- Admin-Übergabe (Entscheidung 0056): zwei Verantwortliche beantragen, 14 Tage kann jeder Admin widersprechen.
CREATE TABLE uebergaben (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	ziel TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	von TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	gestellt TEXT NOT NULL,
	bestaetigt_von TEXT REFERENCES zugaenge (id) ON DELETE CASCADE,
	bestaetigt TEXT,
	status TEXT NOT NULL DEFAULT 'entwurf' CHECK (status IN ('entwurf', 'laeuft', 'widersprochen',
		'vollzogen', 'verfallen', 'zurueckgezogen')),
	erledigt TEXT,
	sperre_aufgehoben TEXT,
	CHECK (bestaetigt_von IS NULL OR bestaetigt_von <> von),
	CHECK (status <> 'laeuft' OR (bestaetigt IS NOT NULL AND bestaetigt_von IS NOT NULL))
) WITHOUT ROWID;
-- Immer nur ein offener Antrag.
CREATE UNIQUE INDEX uebergaben_offen ON uebergaben (raum) WHERE status IN ('entwurf', 'laeuft');

-- Wer nicht mehr verantwortlich ist, kann über einen alten Antrag nichts mehr bewirken.
CREATE TRIGGER uebergabe_ohne_rolle AFTER DELETE ON rollen
WHEN OLD.art IN ('admin', 'verantwortlich') AND NOT EXISTS (
	SELECT 1 FROM rollen WHERE zugang = OLD.zugang AND art IN ('admin', 'verantwortlich'))
BEGIN
	UPDATE uebergaben SET status = 'zurueckgezogen', erledigt = date('now')
	WHERE status IN ('entwurf', 'laeuft') AND OLD.zugang IN (ziel, von, bestaetigt_von);
END;
-- Auf welchem Weg auch immer: Ist die Person Admin, ist der Antrag erfüllt.
CREATE TRIGGER uebergabe_erfuellt AFTER INSERT ON rollen WHEN NEW.art = 'admin'
BEGIN
	UPDATE uebergaben SET status = 'vollzogen', erledigt = date('now')
	WHERE status IN ('entwurf', 'laeuft') AND ziel = NEW.zugang;
END;

-- Das Protokoll kennt mehr Aktionen. Welche es gibt, steht ab jetzt nur noch im Code.
CREATE TABLE konto_protokoll_neu (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	aktion TEXT NOT NULL,
	am INTEGER NOT NULL
) WITHOUT ROWID;
INSERT INTO konto_protokoll_neu SELECT id, raum, zugang, von, aktion, am FROM konto_protokoll;
DROP TABLE konto_protokoll;
ALTER TABLE konto_protokoll_neu RENAME TO konto_protokoll;
CREATE INDEX konto_protokoll_zugang ON konto_protokoll (zugang, am);
CREATE INDEX konto_protokoll_von ON konto_protokoll (von);
CREATE INDEX konto_protokoll_am ON konto_protokoll (raum, am, id);
