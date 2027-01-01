import { bildVorbereiten, GROSS } from './bildHochladen';
import { bildVerkleinern, verkleinernFehlerText } from './fotoVerkleinern';
import { FILM_DATEI_MAX, filmVorbereiten, istFilm } from './film';
import { dateiSenden, fehlerText, formularSenden, type Antwort } from './testraum/konto';

/*
 * Mehrere Dateien hochladen (Entscheidung 0029), für Album-Fotos und Anhänge.
 * Eine nach der anderen: So bleibt das Handy flüssig, und ein Abbruch kostet
 * höchstens die eine Datei.
 */
export type Posten = {
	/** Bleibt bei einem zweiten Versuch gleich, damit nichts doppelt entsteht. */
	id: string;
	datei: File;
	/** Anhang: Dateiname. Foto: Bildunterschrift, beginnt immer leer. */
	name: string;
	stand: 'bereit' | 'laeuft' | 'fehler';
	fehler?: string;
	/** Video: wie weit das Verkleinern ist, danach lädt es hoch. */
	prozent?: number;
};
export type DateiArt = 'foto' | 'dokument';

export const PDF_MAX = 10_000_000;
export const istPdf = (d: File) => d.type === 'application/pdf' || /\.pdf$/i.test(d.name);

/** Was sich schon vor dem Hochladen sagen lässt. */
export function dateiFehler(d: File, art: DateiArt): string | undefined {
	if (istPdf(d)) {
		if (art === 'foto') return 'Hier gehen nur Fotos und Videos.';
		return d.size > PDF_MAX ? 'Zu groß, höchstens 10 MB.' : undefined;
	}
	if (art === 'foto' && istFilm(d))
		return d.size > FILM_DATEI_MAX ? 'Zu groß. Kürze das Video zuerst am Handy.' : undefined;
	const bild = d.type.startsWith('image/') || /\.(hei[cf]|jpe?g|png|webp|avif)$/i.test(d.name);
	if (bild) return undefined;
	return art === 'foto'
		? 'Hier gehen nur Fotos und Videos.'
		: 'Nur PDF oder Bild. Word bitte als PDF sichern.';
}
export const ohneEndung = (name: string) => name.replace(/\.[a-z0-9]{2,5}$/i, '');

function grund(e: Exclude<Antwort<unknown>, { art: 'ok' }>, voll: string): string {
	if (e.art === 'voll') return voll;
	if (e.art === 'speicher-voll') return 'Der Speicher ist voll. Bitte sag einem Admin Bescheid.';
	if (e.art === 'falsch') return 'Diese Datei ließ sich nicht speichern.';
	if (e.art === 'nicht-gefunden') return 'Das darfst du hier nicht (mehr) hochladen.';
	return fehlerText(e);
}

/** Ergebnis: Fehlertext oder nichts. */
export async function fotoSenden(album: string, p: Posten): Promise<string | undefined> {
	const film = istFilm(p.datei)
		? await filmVorbereiten(p.datei, (n) => (p.prozent = n))
		: undefined;
	if (film && 'fehler' in film) return film.fehler;
	const v = await bildVorbereiten(film?.standbild ?? p.datei);
	if ('fehler' in v) return v.fehler;
	const form = new FormData();
	form.set('gross', v.gross, 'gross.jpg');
	form.set('klein', v.klein, 'klein.jpg');
	form.set('text', p.name.trim());
	const dazu = film ? `&film=${film.film.size}&sekunden=${film.sekunden}` : '';
	let e = await formularSenden(`/fotos/${p.id}?album=${encodeURIComponent(album)}${dazu}`, form);
	if (film && e.art === 'ok') {
		p.prozent = undefined;
		e = await dateiSenden(`/filme/${p.id}`, film.film);
	}
	return e.art === 'ok' ? undefined : grund(e, 'In diesem Album ist kein Platz mehr.');
}

export async function anhangSenden(
	sammlung: string,
	ziel: string,
	p: Posten
): Promise<string | undefined> {
	let datei: Blob = p.datei;
	if (!istPdf(p.datei)) {
		const b = await bildVerkleinern(p.datei, [GROSS]);
		if ('fehler' in b) return verkleinernFehlerText(b.fehler);
		datei = b.bilder[0];
	}
	const form = new FormData();
	form.set('datei', datei, 'datei');
	form.set('name', p.name.trim());
	const e = await formularSenden(`/anhaenge/${sammlung}/${encodeURIComponent(ziel)}/${p.id}`, form);
	return e.art === 'ok' ? undefined : grund(e, 'Mehr als zehn Anhänge gehen nicht.');
}
