-- Foto zum Erkennen beim Abhaken (Prüfliste F5, Entscheidung 0037). Eigene Einwilligung, getrennt von den Fotos in Alben.
CREATE TABLE erkennung_zustimmungen (
	kind TEXT NOT NULL REFERENCES kinder (id) ON DELETE CASCADE,
	seite TEXT NOT NULL CHECK (seite IN ('eltern', 'selbst')),
	am INTEGER NOT NULL,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL,
	PRIMARY KEY (kind, seite)
) WITHOUT ROWID;
CREATE INDEX erkennung_zustimmungen_von ON erkennung_zustimmungen (von);

CREATE TABLE erkennungsfotos (
	kind TEXT PRIMARY KEY REFERENCES kinder (id) ON DELETE CASCADE,
	-- Verschlüsselt wie die Notfallkarte.
	inhalt TEXT NOT NULL,
	pfeffer INTEGER NOT NULL,
	am INTEGER NOT NULL,
	von TEXT REFERENCES zugaenge (id) ON DELETE SET NULL
);
CREATE INDEX erkennungsfotos_von ON erkennungsfotos (von);

-- Gilt bis zum Austritt und kommt nicht in den Papierkorb, egal auf welchem Weg ein Kind geht.
CREATE TRIGGER erkennungsfoto_bis_austritt AFTER UPDATE OF status, weg_am ON kinder
WHEN NEW.status <> 'aktiv' OR NEW.weg_am IS NOT NULL
BEGIN
	DELETE FROM erkennungsfotos WHERE kind = NEW.id;
END;

-- Jeder Widerruf löscht das Foto, auch wenn bei 14 bis 17 nur eine Seite widerruft.
CREATE TRIGGER erkennungsfoto_bis_widerruf AFTER DELETE ON erkennung_zustimmungen
BEGIN
	DELETE FROM erkennungsfotos WHERE kind = OLD.kind;
END;
