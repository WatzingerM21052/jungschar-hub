import { IST_LEITUNG, wer } from './kindrechte';
import { KENNUNG } from './lager';
import { eingeloggt, ungueltig, weg, type C } from './mitKonto';
import { FOTOS_AN } from './zustimmung';

/*
 * Der Film zu einem Video (Entscheidung 0044). Das Standbild läuft wie jedes
 * Foto über `fotos.ts`, mit Freigabe, Zustimmung und Papierkorb. Hier kommt nur
 * die zweite Datei dazu, erst danach zählt das Video als fertig.
 */
export const FILM_MAX = 45_000_000;
export const FILM_SEKUNDEN = 120;
export const filmSchluessel = (id: string) => `fotos/${id}/film.mp4`;

type Box = { art: string; von: number; bis: number };
function boxen(d: DataView, von: number, ende: number): Box[] | null {
	const r: Box[] = [];
	let i = von;
	while (i < ende) {
		if (i + 8 > ende || r.length > 200) return null;
		let kopf = 8;
		let laenge = d.getUint32(i);
		if (laenge === 1) {
			if (i + 16 > ende) return null;
			kopf = 16;
			laenge = Number(d.getBigUint64(i + 8));
		}
		if (laenge < kopf || i + laenge > ende) return null;
		const art = String.fromCharCode(...[4, 5, 6, 7].map((n) => d.getUint8(i + n)));
		r.push({ art, von: i + kopf, bis: i + laenge });
		i += laenge;
	}
	return r;
}

/** Nur diese Teile darf es geben. Ort, Kamera und Datum stecken in anderen (`udta`, `meta`, `uuid`). */
const ERLAUBT: Record<string, readonly string[]> = {
	'': ['ftyp', 'moov', 'mdat'],
	moov: ['mvhd', 'trak'],
	trak: ['tkhd', 'edts', 'mdia'],
	mdia: ['mdhd', 'hdlr', 'minf']
};
/** Ein MP4 ohne Ort und Kameradaten, so wie es die App schreibt, mit höchstens Bild und Ton. */
export function filmSauber(film: Uint8Array): boolean {
	const d = new DataView(film.buffer, film.byteOffset, film.byteLength);
	const pruefen = (in_: string, von: number, bis: number): boolean => {
		const teile = boxen(d, von, bis);
		return !!teile?.every((b) => {
			if (!ERLAUBT[in_].includes(b.art)) return false;
			if (b.art === 'hdlr')
				return ['vide', 'soun'].includes(
					String.fromCharCode(...film.subarray(b.von + 8, b.von + 12))
				);
			return !(b.art in ERLAUBT) || pruefen(b.art, b.von, b.bis);
		});
	};
	const oben = boxen(d, 0, film.length);
	return (
		oben?.[0]?.art === 'ftyp' &&
		['moov', 'mdat'].every((a) => oben.filter((b) => b.art === a).length === 1) &&
		pruefen('', 0, film.length)
	);
}

export const filme = eingeloggt(FILM_MAX);

filme.post('/:id', async (c) => {
	const id = c.req.param('id');
	const lager = c.env.DATEIEN;
	if (!KENNUNG.test(id)) return ungueltig(c);
	if (!lager) return c.json({ fehler: 'nicht-eingerichtet' }, 503);
	// Nur, wer das Standbild geschickt hat, und nur zu einem angekündigten Film.
	const da = await c.env.DB.prepare(
		`SELECT film, fertig FROM fotos WHERE id = ?4 AND raum = ?1 AND von = ?2 AND film > 0
			AND weg_am IS NULL AND ${IST_LEITUNG} AND ${FOTOS_AN}`
	)
		.bind(...wer(c.get('ich')).slice(0, 3), id)
		.first<{ film: number; fertig: number }>();
	if (!da) return weg(c);
	if (da.fertig) return c.json({ ok: true });
	const film = new Uint8Array(await c.req.arrayBuffer());
	if (film.length !== da.film || !filmSauber(film)) return ungueltig(c);
	await lager.put(filmSchluessel(id), film, { httpMetadata: { contentType: 'video/mp4' } });
	await c.env.DB.prepare('UPDATE fotos SET fertig = 1 WHERE id = ?1').bind(id).run();
	return c.json({ ok: true });
});

/** „bytes=0-“, „bytes=100-199“ oder „bytes=-500“. `null`: passt nicht zur Datei. */
function bereich(kopf: string, groesse: number): { von: number; bis: number } | null {
	const m = /^bytes=(\d*)-(\d*)$/.exec(kopf);
	if (!m || (!m[1] && !m[2])) return null;
	const von = m[1] ? Number(m[1]) : Math.max(0, groesse - Number(m[2]));
	const bis = m[1] && m[2] ? Math.min(Number(m[2]), groesse - 1) : groesse - 1;
	return von <= bis ? { von, bis } : null;
}

/** Ausliefern in Teilen: Ohne das spielt das iPhone nichts ab, und Springen geht schneller. */
export async function filmAusliefern(c: C, id: string, groesse: number) {
	const kopf = {
		'Accept-Ranges': 'bytes',
		'Cache-Control': 'private, no-cache',
		'Content-Type': 'video/mp4',
		'Content-Security-Policy': "default-src 'none'; sandbox",
		'X-Content-Type-Options': 'nosniff'
	};
	const gefragt = c.req.header('Range');
	const teil = gefragt ? bereich(gefragt, groesse) : { von: 0, bis: groesse - 1 };
	if (!teil) return c.body(null, 416, { ...kopf, 'Content-Range': `bytes */${groesse}` });
	const laenge = teil.bis - teil.von + 1;
	const datei = await c.env.DATEIEN?.get(filmSchluessel(id), {
		range: { offset: teil.von, length: laenge }
	});
	if (!datei) return weg(c);
	return c.body(datei.body as unknown as ReadableStream, gefragt ? 206 : 200, {
		...kopf,
		'Content-Length': String(laenge),
		...(gefragt ? { 'Content-Range': `bytes ${teil.von}-${teil.bis}/${groesse}` } : {})
	});
}
