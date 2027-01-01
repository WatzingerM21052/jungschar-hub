/*
 * Text aus einem Foto lesen (Entscheidung 0043). Gerechnet wird am Gerät, das
 * Foto verlässt es nicht. Geladen wird erst beim ersten Foto, im Build von
 * `_app/texterkennung/<Version>/` (Plugin in `vite.config.ts`).
 */
import { asset } from '$app/paths';
import { fotoZeilen } from './fotoZeilen';
import { bildVerkleinern, verkleinernFehlerText } from '#lib/fotoVerkleinern.ts';

type Tesseract = typeof import('tesseract.js');
type Orte = { tesseract: Tesseract; workerPath: string; corePath: string; langPath: string };
declare const __TEXTERKENNUNG_VERSION__: string;

async function laden(): Promise<Orte> {
	if (import.meta.env.DEV) {
		const [tesseract, worker, kern, sprache] = await Promise.all([
			import('tesseract.js'),
			import('tesseract.js/dist/worker.min.js?url'),
			import('tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'),
			import('@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz?url')
		]);
		return {
			tesseract,
			workerPath: worker.default,
			corePath: kern.default,
			langPath: sprache.default.replace(/\/deu\.traineddata\.gz.*$/, '')
		};
	}
	const ordner = asset(
		`/_app/texterkennung/${__TEXTERKENNUNG_VERSION__}` as Parameters<typeof asset>[0]
	);
	const modul = await import(/* @vite-ignore */ `${ordner}/tesseract.esm.min.js`);
	return {
		tesseract: (modul.default ?? modul) as Tesseract,
		workerPath: `${ordner}/worker.min.js`,
		corePath: ordner,
		langPath: ordner
	};
}

/** Groß genug für Kleingedrucktes, klein genug für den Speicher älterer Handys. */
const FOTO = { kante: 2400, bytes: 6_000_000 };

export class FotoFehler extends Error {}

/** `fortschritt` bekommt 0 bis 100, sobald das Lesen selbst läuft. */
export async function fotoText(
	datei: Blob,
	fortschritt: (prozent: number) => void = () => {}
): Promise<string> {
	const bild = await bildVerkleinern(datei, [FOTO]);
	if ('fehler' in bild) throw new FotoFehler(verkleinernFehlerText(bild.fehler));
	const { tesseract, ...orte } = await laden().catch(() => {
		throw new FotoFehler('Die Texterkennung ließ sich nicht laden. Bist du online?');
	});
	let abbruch: (e: Error) => void = () => {};
	const kaputt = new Promise<never>((_, nein) => (abbruch = nein));
	kaputt.catch(() => {});
	const arbeiter = tesseract.createWorker('deu', tesseract.OEM.LSTM_ONLY, {
		...orte,
		workerBlobURL: false,
		cacheMethod: 'none',
		logger: (m) => {
			if (m.status === 'recognizing text') fortschritt(Math.round(m.progress * 100));
		},
		errorHandler: () =>
			abbruch(new FotoFehler('Die Texterkennung ließ sich nicht laden. Bist du online?'))
	});
	try {
		const w = await Promise.race([arbeiter, kaputt]);
		const { data } = await Promise.race([w.recognize(bild.bilder[0]), kaputt]);
		const text = fotoZeilen(data.text);
		if (text.replace(/[^\p{L}]/gu, '').length < 15)
			throw new FotoFehler(
				'Auf dem Foto ist kaum Text zu erkennen. Am besten gerade von oben und bei gutem Licht.'
			);
		return text;
	} finally {
		void arbeiter.then(
			(w) => w.terminate(),
			() => {}
		);
	}
}
