/**
 * Eigene Bilder (Entscheidung 0028): In den Inhalten steht statt einer Vorlage
 * `eigen:<Kennung>`, die Datei liegt am Server. Server und App lesen das gleich.
 */
export type EigenesBild = `eigen:${string}`;
const FORM = /^eigen:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export const istEigenesBild = (x: unknown): x is EigenesBild =>
	typeof x === 'string' && FORM.test(x);
export const bildAdresse = (bild: EigenesBild, groesse: 'klein' | 'gross') =>
	`/bilder/${bild.slice('eigen:'.length)}/${groesse}` as const;
