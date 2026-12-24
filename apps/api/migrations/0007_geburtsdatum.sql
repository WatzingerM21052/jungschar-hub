-- Wer sich mit dem Gruppen-Code selbst als Mitglied meldet, gibt das Geburtsdatum an (JJJJ-MM-TT).
ALTER TABLE anfragen ADD COLUMN geburtsdatum TEXT;
