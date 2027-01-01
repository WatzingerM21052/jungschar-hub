import { asset } from '$app/paths';
import type { Input, InputVideoTrack } from 'mediabunny';

/*
 * Video vor dem Hochladen verkleinern (Entscheidung 0044): höchstens 720p, neu
 * geschrieben als MP4. So fallen Ort und Kameradaten weg, und der Speicher
 * reicht. Das Original verlässt das Gerät nie. Mediabunny (MPL-2.0) nutzt dafür
 * die Videotechnik des Browsers und wird erst beim ersten Video geladen.
 */
type Mediabunny = typeof import('mediabunny');
declare const __MEDIABUNNY_VERSION__: string;
const mediabunnyLaden = (): Promise<Mediabunny> =>
	import.meta.env.DEV
		? import('mediabunny')
		: import(
				/* @vite-ignore */ asset(
					`/_app/mediabunny/${__MEDIABUNNY_VERSION__}/mediabunny.min.mjs` as Parameters<
						typeof asset
					>[0]
				)
			);

export const FILM_SEKUNDEN = 120;
const KANTE = 1280;
const BITRATE = 2_200_000;
/** So groß darf die gewählte Datei sein. Gelesen wird sie stückweise. */
export const FILM_DATEI_MAX = 1_500_000_000;

export type Film = { film: Blob; sekunden: number; standbild: File };
export const istFilm = (d: File) =>
	d.type.startsWith('video/') || (!d.type && /\.(mp4|mov|m4v|webm)$/i.test(d.name));
/** „1:05“ */
export const filmDauer = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

const gerade = (n: number) => Math.max(2, Math.round(n / 2) * 2);
/** Lange Kante höchstens 1280, beide Seiten gerade, weil H.264 das braucht. */
export function filmMasse(breite: number, hoehe: number): { width: number; height: number } {
	const mass = Math.min(1, KANTE / Math.max(breite, hoehe));
	return { width: gerade(breite * mass), height: gerade(hoehe * mass) };
}

async function standbildAus(
	m: Mediabunny,
	spur: InputVideoTrack,
	sekunden: number
): Promise<File | null> {
	const anfang = await spur.getFirstTimestamp();
	const bild = await new m.CanvasSink(spur).getCanvas(anfang + Math.min(1, sekunden / 2));
	if (!bild) return null;
	const canvas = bild.canvas;
	const blob =
		'convertToBlob' in canvas
			? await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.9 })
			: await new Promise<Blob | null>((ja) => canvas.toBlob(ja, 'image/jpeg', 0.9));
	return blob && new File([blob], 'standbild.jpg', { type: 'image/jpeg' });
}

/** `fortschritt` bekommt 0 bis 100. */
export async function filmVorbereiten(
	datei: File,
	fortschritt: (prozent: number) => void = () => {}
): Promise<Film | { fehler: string }> {
	const geht = {
		nicht: 'Dieses Video lässt sich hier nicht umwandeln. Nimm Chrome, Edge oder Safari.',
		kaputt: 'Dieses Video ließ sich nicht lesen.',
		lang: 'Zu lang, höchstens 2 Minuten. Kürze es zuerst am Handy.'
	};
	if (!('VideoEncoder' in globalThis)) return { fehler: geht.nicht };
	let eingang: Input | undefined;
	try {
		const m = await mediabunnyLaden();
		eingang = new m.Input({
			source: new m.BlobSource(datei),
			formats: [m.MP4, m.QTFF, m.WEBM, m.MATROSKA]
		});
		const spur = await eingang.getPrimaryVideoTrack();
		if (!spur) return { fehler: geht.kaputt };
		const sekunden = Math.ceil((await eingang.computeDuration()) - 0.5);
		if (sekunden > FILM_SEKUNDEN) return { fehler: geht.lang };
		const masse = filmMasse(await spur.getDisplayWidth(), await spur.getDisplayHeight());
		const quality = new m.Quality({ bitrate: BITRATE });
		// H.264 spielt überall. VP9 nur, wo der Browser nichts anderes schreiben kann.
		const codec = await m.getFirstEncodableVideoCodec(['avc', 'vp9'], { ...masse, quality });
		if (!codec || !(await spur.canDecode())) return { fehler: geht.nicht };
		const ton = (await eingang.getPrimaryAudioTrack())
			? await m.getFirstEncodableAudioCodec(['aac', 'opus'])
			: null;
		const standbild = await standbildAus(m, spur, sekunden);
		if (!standbild) return { fehler: geht.kaputt };

		const ziel = new m.BufferTarget();
		const umwandlung = await m.Conversion.init({
			input: eingang,
			output: new m.Output({
				format: new m.Mp4OutputFormat({ fastStart: 'in-memory' }),
				target: ziel
			}),
			tracks: 'primary',
			tags: {},
			video: {
				...{ ...masse, fit: 'fill', codec, quality, forceTranscode: true },
				...{ allowTransformationMetadata: false }
			},
			audio: ton
				? { codec: ton, quality: new m.Quality({ bitrate: 128_000 }), forceTranscode: true }
				: { discard: true }
		});
		if (!umwandlung.isValid) return { fehler: geht.nicht };
		umwandlung.onProgress = (p) => fortschritt(Math.round(p * 100));
		await umwandlung.execute();
		if (!ziel.buffer) return { fehler: geht.kaputt };
		return {
			film: new Blob([ziel.buffer], { type: 'video/mp4' }),
			sekunden: Math.max(1, sekunden),
			standbild
		};
	} catch {
		return { fehler: geht.kaputt };
	} finally {
		eingang?.dispose();
	}
}
