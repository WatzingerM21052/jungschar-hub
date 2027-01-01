-- Wer bei der Aktion wirklich da war (Entscheidung 0038): wer es eingetragen hat, leer heißt „nicht eingetragen“.
ALTER TABLE aktion_anmeldungen ADD COLUMN da_von TEXT;
