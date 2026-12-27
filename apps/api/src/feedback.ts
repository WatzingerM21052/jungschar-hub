import { VERWALTUNG, wer } from './kindrechte';
import { daten, eingeloggt, kennung, text, ungueltig, weg } from './mitKonto';

/*
 * Feedback & Kontakt (Entscheidung 0026). Schreiben darf jedes Konto, lesen nur
 * Admin und Verantwortliche. Geantwortet wird per E-Mail, nicht in der App.
 * Dieselben Längen stehen in der App (`lib/feedback.ts`).
 */
export const BETREFF_MAX = 120;
export const NACHRICHT_MAX = 2000;
const GERAET_MAX = 60;
/** So viele Nachrichten je Konto und Tag. */
export const JE_TAG = 20;
const TAG_MS = 24 * 60 * 60_000;
/** Mehr lädt die App nicht auf einmal, Offenes immer zuerst. */
const LISTE_MAX = 500;
const ARTEN: readonly unknown[] = ['feedback', 'fehler', 'kontakt'];
/** Muster einer Seite wie `/leitung/gruppe/[kind]`. */
const SEITE = /^\/[a-z0-9/[\]-]{0,80}$/i;

// 2000 Zeichen können 8000 Bytes sein.
export const feedback = eingeloggt(16_000);

/** Die Kennung kommt von der App: Ein zweiter Versuch nach einem Netzfehler kommt nicht doppelt an. */
feedback.post('/senden', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	const betreff = text(d.betreff, BETREFF_MAX);
	const nachricht = text(d.nachricht, NACHRICHT_MAX);
	if (!id || !betreff || !nachricht || !ARTEN.includes(d.art)) return ungueltig(c);
	const nurFehler = (x: unknown) => (d.art === 'fehler' ? (x ?? null) : null);
	const seite = nurFehler(d.seite);
	const geraet = nurFehler(d.geraet);
	if (seite !== null && !(typeof seite === 'string' && SEITE.test(seite))) return ungueltig(c);
	if (geraet !== null && !text(geraet, GERAET_MAX)) return ungueltig(c);
	const ich = c.get('ich');
	const jetzt = Date.now();
	const db = c.env.DB;
	const [, da] = await db.batch([
		db
			.prepare(
				`INSERT INTO rueckmeldungen (id, raum, zugang, art, betreff, nachricht, seite, geraet, am)
				SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9
				WHERE (SELECT count(*) FROM rueckmeldungen WHERE zugang = ?3 AND am > ?10) < ?11
				ON CONFLICT DO NOTHING`
			)
			.bind(
				id,
				ich.raum,
				ich.id,
				d.art as string,
				betreff,
				nachricht,
				seite,
				geraet as string | null,
				jetzt,
				jetzt - TAG_MS,
				JE_TAG
			),
		db.prepare('SELECT 1 FROM rueckmeldungen WHERE id = ?1 AND zugang = ?2').bind(id, ich.id)
	]);
	if (da.results.length) return c.json({ ok: true });
	const sekunden = TAG_MS / 1000;
	return c.json({ fehler: 'warten', sekunden }, 429, {
		'Retry-After': String(sekunden)
	});
});

type Zeile = {
	id: string;
	art: string;
	betreff: string;
	nachricht: string;
	seite: string | null;
	geraet: string | null;
	am: number;
	erledigt: number | null;
	erledigtVon: string | null;
	name: string;
	email: string;
};
/** Für alle anderen ist die Liste leer. */
feedback.get('/', async (c) => {
	const r = await c.env.DB.prepare(
		`SELECT f.id, f.art, f.betreff, f.nachricht, f.seite, f.geraet, f.am, f.erledigt_am AS erledigt,
			(SELECT name FROM zugaenge WHERE id = f.erledigt_von) AS erledigtVon, z.name, z.email
		FROM rueckmeldungen f JOIN zugaenge z ON z.id = f.zugang
		WHERE f.raum = ?1 AND ?4 IS NOT NULL AND ${VERWALTUNG}
		ORDER BY f.erledigt_am IS NOT NULL, coalesce(f.erledigt_am, f.am) DESC, f.id LIMIT ${LISTE_MAX}`
	)
		.bind(...wer(c.get('ich')))
		.all<Zeile>();
	return c.json({ rueckmeldungen: r.results });
});

/** Erledigt und zurück. */
feedback.post('/erledigt', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	if (!id || typeof d.ja !== 'boolean') return ungueltig(c);
	const r = await c.env.DB.prepare(
		`UPDATE rueckmeldungen SET erledigt_am = CASE WHEN ?6 = 1 THEN coalesce(erledigt_am, ?7) END,
			erledigt_von = CASE WHEN ?6 = 1 THEN coalesce(erledigt_von, ?2) END
		WHERE id = ?5 AND raum = ?1 AND ?4 IS NOT NULL AND ${VERWALTUNG}`
	)
		.bind(...wer(c.get('ich')), id, d.ja ? 1 : 0, Date.now())
		.run();
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});
