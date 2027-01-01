-- Videos in Alben (Entscheidung 0044): ein Foto mit Film dahinter. Das Foto ist das Standbild.
-- Größe des Films in Bytes, 0 heißt: nur ein Foto. Steckt auch in `bytes`.
ALTER TABLE fotos ADD COLUMN film INTEGER NOT NULL DEFAULT 0;
ALTER TABLE fotos ADD COLUMN sekunden INTEGER NOT NULL DEFAULT 0;
