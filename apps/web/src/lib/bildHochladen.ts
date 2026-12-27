import { bildVerkleinern, verkleinernFehlerText } from './fotoVerkleinern';
import { istEigenesBild, type EigenesBild } from './eigenesBild';
import { fehlerText, formularSenden } from './testraum/konto';

/*
 * Eigenes Bild hochladen (Entscheidung 0028). Das Original verlässt das Gerät
 * nie: Es wird hier verkleinert und neu gezeichnet, ohne Ort und Kameradaten.
 */
/** Lange Kante. Groß für Titelbilder am PC, klein für Karten und Listen. */
export const GROSS = { kante: 1600, bytes: 1_400_000 };
export const KLEIN = { kante: 480, bytes: 180_000 };

export type Vorbereitet = { kennung: string; gross: Blob; klein: Blob };

export async function bildVorbereiten(datei: File): Promise<Vorbereitet | { fehler: string }> {
	const e = await bildVerkleinern(datei, [GROSS, KLEIN]);
	if ('fehler' in e) return { fehler: verkleinernFehlerText(e.fehler) };
	const [gross, klein] = e.bilder;
	return { kennung: crypto.randomUUID(), gross, klein };
}

/** Ein zweiter Versuch mit demselben Bild legt nichts doppelt an. */
export async function bildSenden(
	b: Vorbereitet
): Promise<{ bild: EigenesBild } | { fehler: string }> {
	const form = new FormData();
	form.set('gross', b.gross, 'gross.jpg');
	form.set('klein', b.klein, 'klein.jpg');
	const e = await formularSenden(`/bilder/${b.kennung}`, form);
	if (e.art === 'falsch' || e.art === 'nicht-gefunden')
		return { fehler: 'Das Bild ließ sich nicht speichern. Bitte ein anderes wählen.' };
	if (e.art !== 'ok') return { fehler: fehlerText(e) };
	const bild = `eigen:${b.kennung}`;
	return istEigenesBild(bild) ? { bild } : { fehler: 'Das hat nicht geklappt.' };
}
