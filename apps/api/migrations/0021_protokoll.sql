-- Protokoll ansehen (Entscheidung 0027): zu welcher Gruppe gehört ein Eintrag? Leer: zu keiner.
ALTER TABLE zugriffe ADD COLUMN gruppe TEXT NOT NULL DEFAULT '';

CREATE INDEX zugriffe_am ON zugriffe (raum, am, id);
CREATE INDEX zugriffe_zugang ON zugriffe (raum, zugang, am);
CREATE INDEX konto_protokoll_am ON konto_protokoll (raum, am, id);
