-- Rollen bestehender Konten ändern (Entscheidung 0010) und Ursprungs-Admin (0021): Alles steht im Protokoll.
CREATE TABLE konto_protokoll_neu (
	id TEXT PRIMARY KEY,
	raum TEXT NOT NULL,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	aktion TEXT NOT NULL CHECK (aktion IN ('link-erstellt', 'link-verwendet', 'admin-gegeben', 'admin-entzogen',
		'rollen-geaendert', 'ursprung-hinzugefuegt', 'ursprung-weitergegeben', 'ursprung-abgegeben')),
	am INTEGER NOT NULL
) WITHOUT ROWID;

INSERT INTO konto_protokoll_neu SELECT id, raum, zugang, von, aktion, am FROM konto_protokoll;
DROP TABLE konto_protokoll;
ALTER TABLE konto_protokoll_neu RENAME TO konto_protokoll;
CREATE INDEX konto_protokoll_zugang ON konto_protokoll (zugang, am);
CREATE INDEX konto_protokoll_von ON konto_protokoll (von);

-- Steht an der Admin-Rolle selbst: Ohne Admin-Rolle gibt es keinen Ursprungs-Admin.
ALTER TABLE rollen ADD COLUMN ursprung INTEGER NOT NULL DEFAULT 0 CHECK (ursprung = 0 OR art = 'admin');

-- In jedem Raum ist es zuerst der älteste Admin.
UPDATE rollen SET ursprung = 1
WHERE art = 'admin' AND zugang = (
	SELECT r.zugang FROM rollen r JOIN zugaenge z ON z.id = r.zugang
	WHERE r.art = 'admin' AND z.raum = (SELECT raum FROM zugaenge WHERE id = rollen.zugang)
	ORDER BY r.erstellt, r.zugang LIMIT 1
);

-- Sein Konto übernimmt niemand per Link, auch nicht mit einem älteren.
DELETE FROM passwort_links WHERE zugang IN (SELECT zugang FROM rollen WHERE ursprung = 1);
