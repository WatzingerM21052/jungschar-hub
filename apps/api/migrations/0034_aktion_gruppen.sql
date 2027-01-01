-- In welcher Gruppe ist das Kind bei der Aktion unterwegs (Entscheidung 0045)? Leer: in keiner.
ALTER TABLE aktion_anmeldungen ADD COLUMN team TEXT NOT NULL DEFAULT '';
