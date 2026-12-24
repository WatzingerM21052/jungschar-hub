-- Zweiter Faktor: Code-App und Notfallcodes (Entscheidung 0008). Zeiten in Millisekunden.
-- `geheimnis` ist verschlüsselt, der Schlüssel dazu steht nicht in der Datenbank.
CREATE TABLE zweite_faktoren (
	zugang TEXT PRIMARY KEY REFERENCES zugaenge (id) ON DELETE CASCADE,
	geheimnis TEXT NOT NULL,
	pfeffer INTEGER NOT NULL,
	letzter_schritt INTEGER NOT NULL DEFAULT 0,
	aktiv_seit INTEGER,
	erstellt INTEGER NOT NULL
) WITHOUT ROWID;

-- Nur Prüfwerte. Ein verwendeter Code wird gelöscht.
CREATE TABLE notfallcodes (
	pruefwert TEXT PRIMARY KEY,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE
) WITHOUT ROWID;

CREATE INDEX notfallcodes_zugang ON notfallcodes (zugang);

-- Passwort stimmt, Code fehlt noch. Eigene Tabelle, damit daraus nie eine Sitzung wird.
CREATE TABLE halbe_anmeldungen (
	abdruck TEXT PRIMARY KEY,
	zugang TEXT NOT NULL REFERENCES zugaenge (id) ON DELETE CASCADE,
	erstellt INTEGER NOT NULL
) WITHOUT ROWID;

CREATE INDEX halbe_anmeldungen_zugang ON halbe_anmeldungen (zugang);
