-- Für die Liste „Deine Geräte“: nur eine grobe Bezeichnung, nie die ganze Browser-Kennung.
ALTER TABLE sitzungen ADD COLUMN geraet TEXT NOT NULL DEFAULT '';
