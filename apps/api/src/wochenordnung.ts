import { grenzen } from '../../web/src/lib/eingaben';
import { FUEHRT_MINIS, wer } from './kindrechte';
import { jetztInWien } from './minisLage';
import { veraltet } from './minisSpeichern';
import { daten, eingeloggt, kennung, ungueltig, weg, type C } from './mitKonto';
import { schreiben, type Aenderung } from './testraum';

/*
 * Wochenordnung der Pfarre (Entscheidung 0042). Der Server holt nur die
 * öffentliche Liste und das PDF und reicht es durch. Gelesen wird es am Gerät:
 * Die Messintentionen mit ihren Namen kommen so nie in die Datenbank.
 */
export const wochenordnung = eingeloggt(30_000);

const LISTE_MAX = 1_000_000;
const PDF_MAX = 10 * 1024 * 1024;
/** Die aktuelle Woche und die nächste, ältere braucht niemand. */
const BLAETTER = 2;
const PFAD = /^\/dl\/[\w-]{1,80}\/[\w.-]{1,160}$/;

async function fuehrt(c: C): Promise<boolean> {
	const [raum, zugang, stark] = wer(c.get('ich'));
	const r = await c.env.DB.prepare(`SELECT ${FUEHRT_MINIS} AS ja, ?1 AS raum`)
		.bind(raum, zugang, stark)
		.first<{ ja: number }>();
	return !!r?.ja;
}

/** Nur vom eingestellten Server, auch nach Weiterleitungen. Zwischenspeicher schont die Pfarrseite. */
async function holen(adresse: string, sekunden: number): Promise<Response | null> {
	try {
		const r = await fetch(adresse, {
			signal: AbortSignal.timeout(15_000),
			cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': sekunden, '300-599': 0 } }
		} as RequestInit);
		const fremd = r.url && new URL(r.url).origin !== new URL(adresse).origin;
		if (r.ok && !fremd) return r;
		await r.body?.cancel();
	} catch {
		// Nicht erreichbar oder zu langsam: Die App bietet dann das Hochladen an.
	}
	return null;
}

/** Die neuesten Blätter stehen auf der Seite der Pfarre oben. */
async function blaetter(seite: string): Promise<string[] | null> {
	const r = await holen(seite, 3600);
	if (!r) return null;
	const html = (await r.text()).slice(0, LISTE_MAX);
	const { origin } = new URL(seite);
	const pfade = [...html.matchAll(/href=["']?([^"'\s>]+)[^>]*>\s*Download Wochenordnung/gi)]
		.map((m) => URL.parse(m[1], origin))
		.filter((u) => u?.origin === origin && PFAD.test(u.pathname))
		.map((u) => u!.pathname);
	return [...new Set(pfade)].slice(0, BLAETTER);
}

const nichtDa = (c: C) => c.json({ fehler: 'nicht-erreichbar' }, 502);

wochenordnung.get('/', async (c) => {
	if (!(await fuehrt(c))) return weg(c);
	const seite = c.env.WOCHENORDNUNG;
	if (!seite) return c.json({ blaetter: [] });
	const da = await blaetter(seite);
	return da ? c.json({ blaetter: da }) : nichtDa(c);
});

wochenordnung.get('/pdf', async (c) => {
	if (!(await fuehrt(c))) return weg(c);
	const seite = c.env.WOCHENORDNUNG;
	const pfad = c.req.query('blatt') ?? '';
	// Nur, was gerade auf der Liste steht: So holt der Server nie etwas Fremdes.
	const da = seite ? await blaetter(seite) : [];
	if (!da) return nichtDa(c);
	if (!da.includes(pfad)) return weg(c);
	const r = await holen(new URL(pfad, seite).href, 86_400);
	if (!r) return nichtDa(c);
	const passt =
		r.headers.get('content-type')?.startsWith('application/pdf') &&
		Number(r.headers.get('content-length') ?? 0) <= PDF_MAX;
	if (!passt || !r.body) {
		await r.body?.cancel();
		return nichtDa(c);
	}
	return new Response(r.body, {
		headers: {
			'content-type': 'application/pdf',
			'content-disposition': 'attachment',
			'x-content-type-options': 'nosniff',
			'cache-control': 'no-store'
		}
	});
});

/* ---------- Übernehmen, für Minis-Verantwortliche ohne Kalender ---------- */

type Eingabe = { id: string; start: string; ende: string | null; titel: string; ort: string };
const HOECHSTENS = 40;
const ZEIT = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;
const text = (x: unknown, laenge: number): x is string =>
	typeof x === 'string' && !!x.trim() && x.length <= laenge;

function eingabe(x: unknown): Eingabe | null {
	const e = (x ?? {}) as Record<string, unknown>;
	const zeit = (t: unknown) => typeof t === 'string' && ZEIT.test(t);
	return kennung(e.id) &&
		zeit(e.start) &&
		(e.ende === null || zeit(e.ende)) &&
		text(e.titel, grenzen.titel) &&
		text(e.ort, grenzen.ort)
		? (e as Eingabe)
		: null;
}

/** Neue Gottesdienste anlegen, bestehende nur verschieben. Alles andere am Kalender bleibt, wie es ist. */
wochenordnung.post('/uebernehmen', async (c) => {
	const d = await daten(c);
	if (!Array.isArray(d.termine) || !d.termine.length || d.termine.length > HOECHSTENS)
		return ungueltig(c);
	const termine = d.termine.map(eingabe);
	if (termine.some((t) => !t) || new Set(termine.map((t) => t!.id)).size < termine.length)
		return ungueltig(c);
	const jetzt = jetztInWien();
	if (termine.some((t) => t!.start <= jetzt)) return ungueltig(c);

	const db = c.env.DB;
	const [raum, zugang, stark] = wer(c.get('ich'));
	const [recht, da, hoechste] = await db.batch<Record<string, unknown>>([
		db
			.prepare(
				`SELECT ${FUEHRT_MINIS} AS fuehrt, (SELECT epoche FROM raeume WHERE raum = ?1) AS epoche`
			)
			.bind(raum, zugang, stark),
		db
			.prepare(
				`SELECT id, stand, pos, json, geloescht FROM saetze
				WHERE raum = ?1 AND sammlung = 'termine' AND id IN (SELECT value FROM json_each(?2))`
			)
			.bind(raum, JSON.stringify(termine.map((t) => t!.id))),
		db
			.prepare(
				"SELECT coalesce(max(pos), 0) AS pos FROM saetze WHERE raum = ?1 AND sammlung = 'termine'"
			)
			.bind(raum)
	]);
	if (!recht.results[0].fuehrt) return weg(c);

	type Satz = { id: string; stand: number; pos: number; json: string; geloescht: number };
	const vorhanden = new Map((da.results as Satz[]).map((s) => [s.id, s]));
	let pos = Number(hoechste.results[0].pos);
	const aenderungen: Aenderung[] = [];
	for (const { id, start, ende, titel, ort } of termine as Eingabe[]) {
		const alt = vorhanden.get(id);
		if (alt?.geloescht) return veraltet(c);
		const vorher = alt && (JSON.parse(alt.json) as Record<string, unknown>);
		if (vorher && vorher.gottesdienst !== true) return weg(c);
		const wert: Record<string, unknown> = vorher ?? {
			...{ id, titel: titel.trim(), ort: ort.trim(), gruppe: 'minis', gottesdienst: true }
		};
		wert.start = start;
		delete wert.ende;
		if (ende) wert.ende = ende;
		aenderungen.push({
			...{ s: 'termine', id, pos: alt?.pos ?? ++pos },
			...{ j: JSON.stringify(wert), basis: alt?.stand ?? 0 }
		});
	}
	const e = await schreiben(db, raum, Number(recht.results[0].epoche ?? 1), aenderungen);
	return e.art === 'ok' && e.abgelehnt === '[]' ? c.json({ ok: true }) : veraltet(c);
});
