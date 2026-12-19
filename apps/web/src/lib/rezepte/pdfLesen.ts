/*
 * PDF im Browser lesen (Block E2b). pdf.js und sein Worker (zusammen etwa
 * 1,7 MB) werden erst beim ersten PDF geladen und gehören nicht ins
 * Offline-Paket (`istNachladen` in `pwa/strategie.ts`). Die Datei verlässt
 * das Gerät nicht. Gescannte PDFs ohne Text brauchen Texterkennung (OCR),
 * die kommt mit dem Server.
 */
import { zeilenAusStuecken, type TextStueck } from './pdfZeilen';

export const PDF_MAX_BYTES = 10 * 1024 * 1024;
export const PDF_MAX_SEITEN = 20;

export class PdfFehler extends Error {}

export async function pdfText(daten: ArrayBuffer): Promise<string> {
	if (daten.byteLength > PDF_MAX_BYTES) throw new PdfFehler('Das PDF ist größer als 10 MB.');
	const [pdfjs, worker] = await Promise.all([
		import('pdfjs-dist'),
		import('pdfjs-dist/build/pdf.worker.min.mjs?url')
	]);
	pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
	const aufgabe = pdfjs.getDocument({
		data: new Uint8Array(daten),
		// Keine Formulare und keine Schriften einbinden: Es geht nur um den Text.
		enableXfa: false,
		disableFontFace: true,
		stopAtErrors: false,
		isOffscreenCanvasSupported: false
	});
	let dok;
	try {
		dok = await aufgabe.promise;
	} catch (e) {
		await aufgabe.destroy();
		const name = (e as { name?: string })?.name;
		throw new PdfFehler(
			name === 'PasswordException'
				? 'Das PDF ist mit einem Passwort geschützt.'
				: 'Die Datei lässt sich nicht als PDF lesen.'
		);
	}
	try {
		const zeilen: string[] = [];
		const seiten = Math.min(dok.numPages, PDF_MAX_SEITEN);
		for (let i = 1; i <= seiten; i++) {
			const seite = await dok.getPage(i);
			const inhalt = await seite.getTextContent();
			zeilen.push(...zeilenAusStuecken(inhalt.items as TextStueck[]));
		}
		const text = zeilen.join('\n');
		if (text.replace(/\s/g, '').length < 20)
			throw new PdfFehler(
				'In diesem PDF steht kein lesbarer Text (wohl ein Scan). Texterkennung kommt mit dem Server; bis dahin den Text abtippen oder einfügen.'
			);
		return text;
	} finally {
		await aufgabe.destroy();
	}
}
