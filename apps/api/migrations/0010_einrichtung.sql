-- Einmaliger Link für den ersten Admin im echten Betrieb (Entscheidung 0014).
-- Nur wer Zugang zur Datenbank hat, kann hier etwas eintragen. Vom Schlüssel liegt nur SHA-256 hier.
CREATE TABLE einrichtung (
	pruefwert TEXT PRIMARY KEY,
	bis INTEGER NOT NULL
) WITHOUT ROWID;
