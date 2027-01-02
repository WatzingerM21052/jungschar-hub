import { darfNoch, IST_LEITUNG, wer } from './kindrechte';
import { daten, eingeloggt, ungueltig, weg, type C } from './mitKonto';

/*
 * Rezept von einer Webseite (Entscheidung 0043). Die Adresse kommt von Leuten,
 * darum streng: nur https, nur öffentliche Namen, jede Weiterleitung neu
 * geprüft, klein und kurz. Zurück gehen nur die Rezeptdaten der Seite (JSON-LD),
 * nie die Seite selbst. So taugt der Weg nicht als Umweg ins Netz.
 */
export const rezeptSeite = eingeloggt(4_000);

const SEITE_MAX = 2_000_000;
const DATEN_MAX = 500_000;
const WEITERLEITUNGEN = 4;
const ADRESSE_MAX = 2_000;
/** Namen, die nie im öffentlichen Netz liegen. */
const INTERN = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|onion|arpa)$/;

export function erlaubteAdresse(roh: unknown, eigene: string): URL | null {
	if (typeof roh !== 'string' || roh.length > ADRESSE_MAX) return null;
	const u = URL.parse(roh.trim());
	if (!u || u.protocol !== 'https:' || u.port || u.username || u.password) return null;
	const name = u.hostname.replace(/\.$/, '');
	// Zahlen am Ende (auch hex) und eckige Klammern: eine IP-Adresse statt eines Namens.
	const endung = name.split('.').at(-1)!;
	if (!name.includes('.') || !/^[a-z][a-z0-9-]+$/.test(endung) || INTERN.test(name)) return null;
	return name === eigene ? null : u;
}

/** Liest höchstens `SEITE_MAX`. Der Rest wird nicht mehr geladen. */
async function lesen(r: Response): Promise<string> {
	const leser = r.body!.getReader();
	const text = new TextDecoder();
	let da = 0;
	let html = '';
	for (;;) {
		const { done, value } = await leser.read();
		if (done) return html + text.decode();
		html += text.decode(value, { stream: true });
		da += value.length;
		if (da > SEITE_MAX) {
			await leser.cancel();
			return html.slice(0, SEITE_MAX);
		}
	}
}

/** Nur die Blöcke mit strukturierten Daten, in denen ein Rezept steht. */
export function rezeptDaten(html: string): string[] {
	const bloecke: string[] = [];
	let summe = 0;
	for (const m of html.matchAll(/<script\b[^>]{0,300}application\/ld\+json[^>]{0,300}>/gi)) {
		const von = m.index + m[0].length;
		const bis = html.indexOf('</script', von);
		if (bis < 0) break;
		const block = html.slice(von, bis);
		summe += block.length;
		if (summe > DATEN_MAX) break;
		if (/"Recipe"/.test(block)) bloecke.push(block);
	}
	return bloecke;
}

async function holen(c: C, start: URL): Promise<string | null> {
	const eigene = new URL(c.req.url).hostname;
	const zeit = AbortSignal.timeout(12_000);
	let ziel = start;
	for (let i = 0; i <= WEITERLEITUNGEN; i++) {
		const r = await fetch(ziel.href, {
			redirect: 'manual',
			signal: zeit,
			headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (compatible; Rezept-Import)' }
		});
		const weiter = r.status >= 300 && r.status < 400 ? r.headers.get('location') : null;
		if (weiter === null) {
			const html = /^(text\/html|application\/xhtml\+xml)/i.test(
				r.headers.get('content-type') ?? ''
			);
			if (r.ok && html && r.body) return lesen(r);
			await r.body?.cancel();
			return null;
		}
		await r.body?.cancel();
		const neu = erlaubteAdresse(URL.parse(weiter, ziel)?.href, eigene);
		if (!neu) return null;
		ziel = neu;
	}
	return null;
}

rezeptSeite.post('/', async (c) => {
	const [raum, zugang, stark] = wer(c.get('ich'));
	const recht = await c.env.DB.prepare(
		`SELECT ${IST_LEITUNG} AND ${darfNoch('planen')} AS ja, ?1 AS raum`
	)
		.bind(raum, zugang, stark)
		.first<{ ja: number }>();
	if (!recht?.ja) return weg(c);
	const u = erlaubteAdresse((await daten(c)).adresse, new URL(c.req.url).hostname);
	if (!u) return ungueltig(c);
	const html = await holen(c, u).catch(() => null);
	// `null`: Die Seite selbst war nicht zu lesen, unser Server schon.
	return c.json({ bloecke: html === null ? null : rezeptDaten(html) });
});
