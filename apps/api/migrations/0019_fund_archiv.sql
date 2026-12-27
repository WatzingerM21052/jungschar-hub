-- Archiv (Entscheidung 0025): Ausgetragenes heißt weiter `weg = 'abgeholt'`. Diese Spalte sagt,
-- ob es in Wahrheit weitergegeben wurde, etwa gespendet, weil sich niemand gemeldet hat.
ALTER TABLE fundstuecke ADD COLUMN weitergegeben INTEGER NOT NULL DEFAULT 0 CHECK (weitergegeben IN (0, 1));
