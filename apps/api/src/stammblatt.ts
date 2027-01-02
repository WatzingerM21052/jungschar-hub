import {
	ABHOLER_MAX,
	HINWEIS_MAX,
	erlaubnisKatalog,
	type Abholplan
} from '../../web/src/lib/verwaltung/stammblatt';
import { telefonGueltig } from '../../web/src/lib/verwaltung/abholung';
import type { Erlaubnisse, Kontaktperson } from '../../web/src/lib/verwaltung/modell';
import { darfNoch, FAMILIE, LEITET, wer } from './kindrechte';
import { PFEFFER_FASSUNG } from './konto';
import { entschluesseln, verschluesseln } from './krypto';
import { daten, eingeloggt, kennung, protokoll, text, ungueltig, weg, type C } from './mitKonto';
import { AUF_PAPIER, ELTERN_ZAEHLEN } from './zustimmung';

/*
 * Stammblatt (Entscheidung 0040). Erlaubnisse und Abholung trägt die Familie
 * ein, den Hinweis die Leitung. Wer abholen darf, bekommt die Leitung erst auf
 * ausdrücklichen Tipp, und der steht im Protokoll.
 */
export const stammblatt = eingeloggt();

/** Ohne verbundene Eltern trägt die Leitung ein, was auf dem Zettel steht. */
const VOM_ZETTEL = `(${LEITET} AND ${AUF_PAPIER} AND ${darfNoch('stammblatt')})`;
/** Erlaubnisse geben die Eltern, ab 18 mit eigenem Konto das Mitglied selbst. */
const DARF_ERLAUBEN = `((${FAMILIE} AND (NOT ${ELTERN_ZAEHLEN} OR EXISTS (
	SELECT 1 FROM kind_konten e WHERE e.kind = k.id AND e.zugang = ?2 AND e.art = 'eltern'))) OR ${VOM_ZETTEL})`;
const DARF_ABHOLUNG = `(${FAMILIE} OR ${VOM_ZETTEL})`;
const DARF_HINWEIS = `(${LEITET} AND ${darfNoch('stammblatt')})`;

const LEER: Abholplan = { erlaubnisse: {}, abholung: [] };
const zu = (c: C, zweck: 'stammblatt' | 'hinweis', id: string, x: unknown) =>
	verschluesseln(
		c.get('pfeffer'),
		zweck,
		id,
		new Uint8Array(new TextEncoder().encode(JSON.stringify(x)))
	);
async function auf<T>(
	c: C,
	zweck: 'stammblatt' | 'hinweis',
	id: string,
	wert: string | null
): Promise<T | null> {
	if (!wert) return null;
	const klar = await entschluesseln(c.get('pfeffer'), zweck, id, wert);
	return JSON.parse(new TextDecoder().decode(klar)) as T;
}

type Zeile = {
	familie: number;
	erlauben: number;
	abholen: number;
	hinweisen: number;
	blatt: string | null;
	stand: number | null;
	hinweis: string | null;
	hinweisStand: number | null;
};
const zeile = (c: C, id: string) =>
	c.env.DB.prepare(
		`SELECT ${FAMILIE} AS familie, ${DARF_ERLAUBEN} AS erlauben, ${DARF_ABHOLUNG} AS abholen,
			${DARF_HINWEIS} AS hinweisen, f.inhalt AS blatt, f.stand, h.inhalt AS hinweis, h.stand AS hinweisStand
		FROM kinder k LEFT JOIN stammblaetter f ON f.kind = k.id AND f.teil = 'familie'
		LEFT JOIN stammblaetter h ON h.kind = k.id AND h.teil = 'hinweis'
		WHERE k.id = ?5 AND (${LEITET} OR ${FAMILIE})`
	)
		.bind(...wer(c.get('ich')), id)
		.first<Zeile>();

stammblatt.post('/', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	const z = await zeile(c, id);
	if (!z) return weg(c);
	const b = (await auf<Abholplan>(c, 'stammblatt', id, z.blatt)) ?? LEER;
	return c.json({
		erlaubnisse: b.erlaubnisse,
		abholer: b.abholung.length,
		...(z.familie ? { abholung: b.abholung } : {}),
		stand: z.stand ?? 0,
		hinweis: (await auf<string>(c, 'hinweis', id, z.hinweis)) ?? '',
		hinweisStand: z.hinweisStand ?? 0,
		darf: { erlaubnisse: !!z.erlauben, abholung: !!z.abholen, hinweis: !!z.hinweisen }
	});
});

/** Der Blick der Leitung steht vorher im Protokoll. */
stammblatt.post('/abholung', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	const z = await zeile(c, id);
	if (!z) return weg(c);
	const b = (await auf<Abholplan>(c, 'stammblatt', id, z.blatt)) ?? LEER;
	if (!z.familie && b.abholung.length)
		await protokoll(c, 'abholung-angesehen', id, { nurNachAenderung: false }).run();
	return c.json({ abholung: b.abholung });
});

function erlaubnisForm(x: unknown): Erlaubnisse | null {
	if (typeof x !== 'object' || !x || Array.isArray(x)) return null;
	const e = x as Record<string, unknown>;
	const bekannt = erlaubnisKatalog.map((k) => k.id);
	if (!Object.entries(e).every(([k, w]) => bekannt.includes(k as never) && typeof w === 'boolean'))
		return null;
	return e as Erlaubnisse;
}
function abholForm(x: unknown): Kontaktperson[] | null {
	if (!Array.isArray(x) || x.length > ABHOLER_MAX) return null;
	const liste: Kontaktperson[] = [];
	for (const p of x as Record<string, unknown>[]) {
		const [name, beziehung, telefon] = [
			text(p?.name, 80),
			text(p?.beziehung ?? '', 40),
			text(p?.telefon, 30)
		];
		if (!name || beziehung === null || !telefon || !telefonGueltig(telefon)) return null;
		liste.push({ name, beziehung, telefon });
	}
	return liste;
}

/** Schreibt einen Teil, wenn er noch so ist, wie die App ihn zuletzt gesehen hat. */
async function schreiben(
	c: C,
	id: string,
	teil: 'familie' | 'hinweis',
	inhalt: string,
	stand: unknown,
	darf: string,
	aktion: string
) {
	const [r] = await c.env.DB.batch<{ stand: number }>([
		c.env.DB.prepare(
			`INSERT INTO stammblaetter AS s (kind, teil, inhalt, pfeffer, stand, am, von)
			SELECT k.id, ?6, ?7, ?8, 1, ?9, ?2 FROM kinder k
			WHERE k.id = ?5 AND ?4 IS NOT NULL AND ${darf}
				AND coalesce((SELECT stand FROM stammblaetter WHERE kind = k.id AND teil = ?6), 0) = ?10
			ON CONFLICT (kind, teil) DO UPDATE SET inhalt = excluded.inhalt, pfeffer = excluded.pfeffer,
				stand = s.stand + 1, am = excluded.am, von = excluded.von
			RETURNING stand`
		).bind(...wer(c.get('ich')), id, teil, inhalt, PFEFFER_FASSUNG, Date.now(), Number(stand)),
		protokoll(c, aktion, id)
	]);
	return r.results[0]
		? c.json({ stand: r.results[0].stand })
		: c.json({ fehler: 'inzwischen-geaendert' }, 409);
}

/** Wer Erlaubnisse nicht geben darf (14 bis 17), lässt sie weg und ändert nur die Abholung. */
stammblatt.post('/speichern', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	const abholung = abholForm(d.abholung);
	const neu = d.erlaubnisse === undefined ? undefined : erlaubnisForm(d.erlaubnisse);
	if (!id || !abholung || neu === null) return ungueltig(c);
	const z = await zeile(c, id);
	if (!z?.abholen || (neu && !z.erlauben)) return weg(c);
	// Gilt nur zusammen mit demselben Stand, also nie mit veralteten Erlaubnissen.
	if ((z.stand ?? 0) !== Number(d.stand)) return c.json({ fehler: 'inzwischen-geaendert' }, 409);
	const alt = (await auf<Abholplan>(c, 'stammblatt', id, z.blatt)) ?? LEER;
	const blatt: Abholplan = { erlaubnisse: neu ?? alt.erlaubnisse, abholung };
	return schreiben(
		c,
		id,
		'familie',
		await zu(c, 'stammblatt', id, blatt),
		d.stand,
		neu ? `${DARF_ERLAUBEN} AND ${DARF_ABHOLUNG}` : DARF_ABHOLUNG,
		'stammblatt-geaendert'
	);
});

stammblatt.post('/hinweis', async (c) => {
	const d = await daten(c);
	const id = kennung(d.id);
	const hinweis = text(d.hinweis, HINWEIS_MAX);
	if (!id || hinweis === null) return ungueltig(c);
	if (!(await zeile(c, id))?.hinweisen) return weg(c);
	return schreiben(
		c,
		id,
		'hinweis',
		await zu(c, 'hinweis', id, hinweis),
		d.stand,
		DARF_HINWEIS,
		'hinweis-geaendert'
	);
});
