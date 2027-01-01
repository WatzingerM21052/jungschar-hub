import { istEigenesBild } from '../../web/src/lib/eigenesBild';
import { istMotiv } from '../../web/src/lib/gruppe/symbol';
import { bildPasst } from './bilder';
import { ERKENNUNG_AN, ERKENNUNG_FOTO, ERKENNUNG_SEITEN } from './erkennung';
import { FREIGEGEBEN } from './protokollFreigabe';
import { PFEFFER_FASSUNG } from './konto';
import { FOTO_FASSUNG } from '../../web/src/lib/verwaltung/fotoZustimmung';
import { FOTO_ANMERKUNG_MAX } from '../../web/src/lib/verwaltung/fotos';
import { darfNoch, FAMILIE, LEITET, leitetGruppe, tagVor, VERWALTUNG, wer } from './kindrechte';
import { entschluesseln, verschluesseln } from './krypto';
import { daten, eingeloggt, protokoll, ungueltig, weg, type C } from './mitKonto';
import { AUF_PAPIER, ELTERN_ZAEHLEN, SELBST_ZAEHLT, WIRKSAM } from './zustimmung';

/*
 * Gruppen und Kinder (Entscheidung 0011). Jede Aktion nimmt nur die Felder an,
 * die sie kennt, und trägt ihre Rechte im SQL. „Gibt es nicht“ und „darfst du
 * nicht“ klingen gleich, sonst ließe sich nach Kindern suchen.
 */
export const KINDER_SEITE = 500;
const NAME_MAX = 40;
const HINWEIS_MAX = 200;
const ALLERGENE = 'ABCDEFGHLMNOPR';
const ERNAEHRUNG = ['isst alles', 'vegetarisch', 'vegan'];

/** `null`: kein Text, zu lang oder mit Steuer- und Richtungszeichen. */
function textForm(x: unknown, hoechstens: number, pflicht = false): string | null {
	if (x === undefined && !pflicht) return '';
	if (typeof x !== 'string') return null;
	const t = x.normalize('NFC').replace(/\s+/g, ' ').trim();
	return (pflicht && !t) ||
		[...t].length > hoechstens ||
		/[\p{Cc}\p{Cf}]/u.test(t.replace(/\u200d/g, ''))
		? null
		: t;
}
export const kindName = (x: unknown) => textForm(x, NAME_MAX, true);

/** `undefined`: ungültig, `null`: nicht angegeben. */
export function geburtstagForm(x: unknown): string | null | undefined {
	if (x === null || x === undefined || x === '') return null;
	if (typeof x !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(x)) return undefined;
	const d = new Date(`${x}T00:00:00Z`);
	const echt = !Number.isNaN(d.getTime()) && d.toISOString().startsWith(x);
	return echt && x <= tagVor(0) && x > tagVor(100) ? x : undefined;
}

export type Karte = {
	kontakte: { name: string; beziehung: string; telefon: string }[];
	allergene: string[];
	medikamente: string;
	ernaehrung: string;
	hinweis: string;
};
function karteForm(x: unknown): Karte | null {
	if (!x || typeof x !== 'object') return null;
	const e = x as Record<string, unknown>;
	const { kontakte = [], allergene = [], ernaehrung = '' } = e;
	if (!Array.isArray(kontakte) || kontakte.length > 2 || !Array.isArray(allergene)) return null;
	const liste: Karte['kontakte'] = [];
	for (const k of kontakte as Record<string, unknown>[]) {
		const name = textForm(k?.name, 80, true);
		const beziehung = textForm(k?.beziehung, 40);
		const telefon = textForm(k?.telefon, 30, true);
		if (name === null || beziehung === null || telefon === null || !/^[\d +()/-]+$/.test(telefon))
			return null;
		liste.push({ name, beziehung, telefon });
	}
	if (!allergene.every((a) => typeof a === 'string' && a.length === 1 && ALLERGENE.includes(a)))
		return null;
	const medikamente = textForm(e.medikamente, 300);
	const hinweis = textForm(e.hinweis, HINWEIS_MAX);
	if (medikamente === null || hinweis === null) return null;
	if (ernaehrung !== '' && !ERNAEHRUNG.includes(ernaehrung as string)) return null;
	return {
		kontakte: liste,
		allergene: [...new Set(allergene as string[])].sort(),
		medikamente,
		ernaehrung: ernaehrung as string,
		hinweis
	};
}

/** Nichts geändert: Hat jemand anderes den Datensatz geändert, oder geht er einen nichts an? */
async function warumNicht(c: C, id: string, recht: string) {
	const da = await c.env.DB.prepare(`SELECT 1 FROM kinder k WHERE k.id = ?5 AND ${recht}`)
		.bind(...wer(c.get('ich')), id)
		.first();
	return da ? c.json({ fehler: 'inzwischen-geaendert' }, 409) : weg(c);
}

/** Eltern immer, ein Mitglied nur, wenn keine Eltern verbunden sind. */
const DARF_DATUM = `(EXISTS (SELECT 1 FROM kind_konten x WHERE x.kind = k.id AND x.zugang = ?2 AND x.art = 'eltern')
	OR NOT EXISTS (SELECT 1 FROM kind_konten x WHERE x.kind = k.id AND x.art = 'eltern'))`;

export const kinder = eingeloggt();

/** Alle Kinder, die dieses Konto sehen darf. Ohne Gesundheitsdaten, nur ob es eine Notfallkarte gibt. */
kinder.get('/', async (c) => {
	const db = c.env.DB;
	const ich = c.get('ich');
	const [liste, gruppen, an] = await Promise.all([
		db
			.prepare(
				`SELECT k.id, k.vorname, k.nachname, k.rufname, k.geburtsdatum, k.tshirt, k.status, k.stand,
					${LEITET} AS leitung, ${FAMILIE} AS familie, NOT ${DARF_DATUM} AS datumFest,
					(SELECT json_group_array(gruppe) FROM kind_gruppen WHERE kind = k.id) AS gruppen,
					EXISTS (SELECT 1 FROM notfallkarten n WHERE n.kind = k.id) AS karte,
					EXISTS (SELECT 1 FROM stammblaetter s WHERE s.kind = k.id AND s.teil = 'familie') AS blatt, ${FREIGEGEBEN} AS protokoll,
					${ERKENNUNG_FOTO} AS erkennungsfoto, ${ERKENNUNG_SEITEN} AS erkennungSeiten,
					${WIRKSAM} AS fotosGelten, ${ELTERN_ZAEHLEN} AS elternZaehlen, ${SELBST_ZAEHLT} AS selbstZaehlt, ${AUF_PAPIER} AS aufPapier,
					(SELECT art FROM kind_konten m WHERE m.kind = k.id AND m.zugang = ?2) AS seite,
					(SELECT json_group_object(z.seite, json_object('zugestimmt', json(iif(z.zugestimmt, 'true', 'false')),
						'anmerkung', z.anmerkung, 'am', z.am)) FROM foto_zustimmungen z WHERE z.kind = k.id) AS fotoSeiten,
					(SELECT json_object('am', a.am, 'abgelehntAm', a.antwort_am, 'begruendung', a.antwort)
						FROM loeschantraege a WHERE a.kind = k.id AND ${FAMILIE}) AS loeschantrag
				FROM kinder k WHERE k.id > ?5 AND (${LEITET} OR ${FAMILIE})
				ORDER BY k.id LIMIT ${KINDER_SEITE}`
			)
			.bind(...wer(ich), c.req.query('nach') ?? '')
			.all<
				Record<string, unknown> & {
					id: string;
					gruppen: string;
					fotoSeiten: string;
					erkennungSeiten: string;
					loeschantrag: string | null;
				}
			>(),
		db
			.prepare(
				`SELECT gr.id, gr.name, gr.symbol, gr.alter_von AS alterVon, gr.alter_bis AS alterBis, gr.stand, gr.minis,
					${leitetGruppe('gr.id')} AS leitung
				FROM gruppen gr WHERE gr.raum = ?1 AND (${leitetGruppe('gr.id')} OR EXISTS (
					SELECT 1 FROM kind_gruppen x JOIN kinder k ON k.id = x.kind WHERE x.gruppe = gr.id AND ${FAMILIE}))
				ORDER BY gr.name, gr.id`
			)
			.bind(...wer(ich))
			.all<Record<string, unknown>>(),
		db.prepare(`SELECT ${ERKENNUNG_AN} AS an`).bind(ich.raum).first<number>('an')
	]);
	const erkennung = !!an;
	return c.json({
		erkennung,
		gruppen: gruppen.results.map((g) => ({
			...g,
			leitung: !!g.leitung,
			minis: !!g.minis
		})),
		kinder: liste.results.map(
			({
				fotosGelten,
				elternZaehlen,
				selbstZaehlt,
				aufPapier,
				seite,
				fotoSeiten,
				erkennungSeiten,
				...k
			}) => ({
				...k,
				fotos: {
					gilt: !!fotosGelten,
					zaehlt: [...(elternZaehlen ? ['eltern'] : []), ...(selbstZaehlt ? ['selbst'] : [])],
					...(k.familie ? { seite } : {}),
					...(k.leitung && aufPapier ? { aufPapier: true } : {}),
					seiten: JSON.parse(fotoSeiten) as Record<string, unknown>
				},
				erkennungSeiten: JSON.parse(erkennungSeiten) as string[],
				gruppen: JSON.parse(k.gruppen) as string[],
				leitung: !!k.leitung,
				familie: !!k.familie,
				karte: !!k.karte,
				blatt: !!k.blatt,
				protokoll: !!k.protokoll,
				datumFest: !!k.datumFest,
				loeschantrag: k.loeschantrag ? (JSON.parse(k.loeschantrag) as object) : null
			})
		),
		weiter: liste.results.length === KINDER_SEITE ? liste.results.at(-1)!.id : null
	});
});

/** Neue Gruppe (nur Verwaltung) oder eine bestehende ändern (auch ihre Leitung). */
kinder.post('/gruppe/speichern', async (c) => {
	const d = await daten(c);
	const name = textForm(d.name, 30, true);
	const symbol =
		typeof d.symbol === 'string' && (istMotiv(d.symbol) || istEigenesBild(d.symbol))
			? d.symbol
			: textForm(d.symbol, 4);
	const { alterVon: von, alterBis: bis } = d as {
		alterVon: number;
		alterBis: number;
	};
	if (name === null || symbol === null || !Number.isInteger(von) || !Number.isInteger(bis))
		return ungueltig(c);
	if (von < 0 || bis > 18 || von > bis) return ungueltig(c);
	const db = c.env.DB;
	const [raum, zugang, stark] = wer(c.get('ich'));
	if (d.id === undefined) {
		const id = crypto.randomUUID();
		const [r] = await db.batch([
			db
				.prepare(
					`INSERT INTO gruppen (id, raum, name, symbol, alter_von, alter_bis)
					SELECT ?4, ?1, ?5, ?6, ?7, ?8 WHERE ${VERWALTUNG} AND ${bildPasst('?6')}`
				)
				.bind(raum, zugang, stark, id, name, symbol, von, bis),
			protokoll(c, 'gruppe-angelegt', '', { gruppe: id })
		]);
		return r.meta.changes ? c.json({ id, stand: 1 }) : weg(c);
	}
	const id = String(d.id);
	const darf = `${leitetGruppe('?4')} AND ${darfNoch('gruppe-bearbeiten')}`;
	const bild = istEigenesBild(symbol) ? symbol : null;
	const [r] = await db.batch<{ stand: number }>([
		db
			.prepare(
				`UPDATE gruppen SET name = ?5, symbol = ?6, alter_von = ?7, alter_bis = ?8, stand = stand + 1
				WHERE id = ?4 AND raum = ?1 AND stand = ?9 AND ${darf}
					AND ${bildPasst('?6')} RETURNING stand`
			)
			.bind(raum, zugang, stark, id, name, symbol, von, bis, Number(d.stand)),
		protokoll(c, 'gruppe-bearbeitet', '', { gruppe: id })
	]);
	if (r.results[0]) return c.json({ id, stand: r.results[0].stand });
	const da = await db
		.prepare(`SELECT 1 WHERE ${darf} AND ${bildPasst('?5')}`)
		.bind(raum, zugang, stark, id, bild)
		.first();
	return da ? c.json({ fehler: 'inzwischen-geaendert' }, 409) : weg(c);
});

/** Die Leitung legt nur Name und Gruppe an, alles andere ergänzt die Familie. */
kinder.post('/anlegen', async (c) => {
	const d = await daten(c);
	const [vorname, nachname] = [kindName(d.vorname), kindName(d.nachname)];
	if (!vorname || !nachname || typeof d.gruppe !== 'string') return ungueltig(c);
	const id = crypto.randomUUID();
	const [raum, zugang, stark] = wer(c.get('ich'));
	const r = await c.env.DB.batch([
		c.env.DB.prepare(
			`INSERT INTO kinder (id, raum, vorname, nachname, erstellt)
			SELECT ?4, ?1, ?5, ?6, ?7 WHERE ${leitetGruppe('?8')} AND ${darfNoch('aufnehmen')}`
		).bind(raum, zugang, stark, id, vorname, nachname, Date.now(), d.gruppe),
		c.env.DB.prepare(
			'INSERT INTO kind_gruppen (kind, gruppe) SELECT id, ?2 FROM kinder WHERE id = ?1'
		).bind(id, d.gruppe),
		protokoll(c, 'kind-angelegt', id)
	]);
	return r[0].meta.changes ? c.json({ id, stand: 1 }) : weg(c);
});

/** Den Namen ändert die Leitung. */
kinder.post('/name', async (c) => {
	const d = await daten(c);
	const [vorname, nachname] = [kindName(d.vorname), kindName(d.nachname)];
	if (!vorname || !nachname) return ungueltig(c);
	const id = String(d.id);
	const recht = `${LEITET} AND ${darfNoch('stammblatt')}`;
	const [r] = await c.env.DB.batch<{ stand: number }>([
		c.env.DB.prepare(
			`UPDATE kinder AS k SET vorname = ?6, nachname = ?7, stand = stand + 1
			WHERE k.id = ?5 AND k.stand = ?8 AND ${recht} RETURNING stand`
		).bind(...wer(c.get('ich')), id, vorname, nachname, Number(d.stand)),
		protokoll(c, 'kind-bearbeitet', id)
	]);
	return r.results[0] ? c.json({ stand: r.results[0].stand }) : warumNicht(c, id, recht);
});

/**
 * Rufname, Geburtsdatum und T-Shirt pflegt die Familie. Das Geburtsdatum darf
 * ein Mitglied mit verbundenen Eltern nicht selbst ändern: Mit „18“ könnte es
 * sie sonst aussperren.
 */
kinder.post('/stammdaten', async (c) => {
	const d = await daten(c);
	const rufname = textForm(d.rufname, NAME_MAX);
	const tshirt = textForm(d.tshirt, 10);
	const geburtsdatum = geburtstagForm(d.geburtsdatum);
	if (rufname === null || tshirt === null || geburtsdatum === undefined) return ungueltig(c);
	const id = String(d.id);
	const [r] = await c.env.DB.batch<{ stand: number }>([
		c.env.DB.prepare(
			`UPDATE kinder AS k SET rufname = ?6, tshirt = ?7, geburtsdatum = ?8, stand = stand + 1
			WHERE k.id = ?5 AND k.stand = ?9 AND ${FAMILIE} AND (k.geburtsdatum IS ?8 OR ${DARF_DATUM})
			RETURNING stand`
		).bind(...wer(c.get('ich')), id, rufname, tshirt, geburtsdatum, Number(d.stand)),
		protokoll(c, 'kind-bearbeitet', id)
	]);
	return r.results[0] ? c.json({ stand: r.results[0].stand }) : warumNicht(c, id, FAMILIE);
});

/** In eine Gruppe geben oder herausnehmen: nur bei Gruppen, die man selbst leitet. */
kinder.post('/gruppe', async (c) => {
	const d = await daten(c);
	if (typeof d.gruppe !== 'string' || typeof d.dabei !== 'boolean') return ungueltig(c);
	const id = String(d.id);
	const db = c.env.DB;
	const werte = [...wer(c.get('ich')), id, d.gruppe] as const;
	const darf = `EXISTS (SELECT 1 FROM kinder k WHERE k.id = ?5 AND ${LEITET}) AND ${leitetGruppe('?6')}
		AND ${darfNoch(d.dabei ? 'wechsel' : 'herausnehmen')}`;
	const erlaubt = await db
		.prepare(`SELECT 1 WHERE ${darf}`)
		.bind(...werte)
		.first();
	if (!erlaubt) return weg(c);
	await db.batch([
		db
			.prepare(
				d.dabei
					? `INSERT OR IGNORE INTO kind_gruppen (kind, gruppe) SELECT ?5, ?6 WHERE ${darf}`
					: `DELETE FROM kind_gruppen WHERE kind = ?5 AND gruppe = ?6 AND ${darf}`
			)
			.bind(...werte),
		protokoll(c, d.dabei ? 'in-gruppe-gegeben' : 'aus-gruppe-genommen', id, {
			gruppe: d.gruppe
		})
	]);
	return c.json({ ok: true });
});

/** „Nicht mehr dabei“ meldet die Leitung. Zurücknehmen kann es nur die Verwaltung. */
kinder.post('/sperren', async (c) => {
	const d = await daten(c);
	if (typeof d.gesperrt !== 'boolean') return ungueltig(c);
	const id = String(d.id);
	const recht = d.gesperrt
		? `${LEITET} AND ${darfNoch('herausnehmen')}`
		: `(k.raum = ?1 AND k.weg_am IS NULL AND ${VERWALTUNG})`;
	const [r] = await c.env.DB.batch<{ stand: number }>([
		c.env.DB.prepare(
			`UPDATE kinder AS k SET status = ?6, stand = stand + 1
			WHERE k.id = ?5 AND k.stand = ?7 AND ${recht} RETURNING stand`
		).bind(...wer(c.get('ich')), id, d.gesperrt ? 'gesperrt' : 'aktiv', Number(d.stand)),
		protokoll(c, d.gesperrt ? 'nicht-mehr-dabei' : 'wieder-dabei', id)
	]);
	return r.results[0] ? c.json({ stand: r.results[0].stand }) : warumNicht(c, id, recht);
});

/** Notfallkarte öffnen. Sieht die Leitung hinein, steht es vorher im Protokoll. */
kinder.post('/karte', async (c) => {
	const id = String((await daten(c)).id);
	const k = await c.env.DB.prepare(
		`SELECT ${FAMILIE} AS familie, n.inhalt, n.stand, n.einwilligung_am AS am
		FROM kinder k LEFT JOIN notfallkarten n ON n.kind = k.id
		WHERE k.id = ?5 AND (${LEITET} OR ${FAMILIE})`
	)
		.bind(...wer(c.get('ich')), id)
		.first<{
			familie: number;
			inhalt: string | null;
			stand: number;
			am: number;
		}>();
	if (!k) return weg(c);
	if (!k.inhalt) return c.json({ karte: null, stand: 0 });
	if (!k.familie)
		await protokoll(c, 'notfallkarte-geoeffnet', id, {
			nurNachAenderung: false
		}).run();
	const klar = await entschluesseln(c.get('pfeffer'), 'notfallkarte', id, k.inhalt);
	return c.json({
		karte: JSON.parse(new TextDecoder().decode(klar)) as Karte,
		stand: k.stand,
		einwilligungAm: k.am
	});
});

/** Wofür die Familie zustimmt. Ändert sich der Zweck, braucht es einen neuen Wert und eine neue Zustimmung. */
export const EINWILLIGUNG = 'notfall-und-essen';

/** Nur die Familie, und nur mit Einwilligung zu Gesundheitsdaten. */
kinder.post('/karte/speichern', async (c) => {
	const d = await daten(c);
	const karte = karteForm(d.karte);
	if (!karte) return ungueltig(c);
	if (d.einwilligung !== EINWILLIGUNG) return c.json({ fehler: 'einwilligung-fehlt' }, 400);
	const id = String(d.id);
	const inhalt = await verschluesseln(
		c.get('pfeffer'),
		'notfallkarte',
		id,
		new Uint8Array(new TextEncoder().encode(JSON.stringify(karte)))
	);
	const [r] = await c.env.DB.batch<{ stand: number }>([
		// Die Einwilligung bleibt die erste, solange sie nicht widerrufen wurde.
		c.env.DB.prepare(
			`INSERT INTO notfallkarten AS n (kind, inhalt, pfeffer, einwilligung_am, einwilligung_von, stand)
			SELECT k.id, ?6, ?7, ?8, ?2, 1 FROM kinder k
			WHERE k.id = ?5 AND ${FAMILIE}
				AND coalesce((SELECT stand FROM notfallkarten WHERE kind = k.id), 0) = ?9
			ON CONFLICT (kind) DO UPDATE SET
				inhalt = excluded.inhalt, pfeffer = excluded.pfeffer, stand = n.stand + 1
			RETURNING stand`
		).bind(...wer(c.get('ich')), id, inhalt, PFEFFER_FASSUNG, Date.now(), Number(d.stand)),
		protokoll(c, 'notfallkarte-gespeichert', id)
	]);
	return r.results[0] ? c.json({ stand: r.results[0].stand }) : warumNicht(c, id, FAMILIE);
});

/** Widerruf der Einwilligung: Die Karte ist sofort gelöscht. */
kinder.post('/karte/widerrufen', async (c) => {
	const id = String((await daten(c)).id);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`DELETE FROM notfallkarten WHERE kind = ?5
				AND EXISTS (SELECT 1 FROM kinder k WHERE k.id = ?5 AND ${FAMILIE})`
		).bind(...wer(c.get('ich')), id),
		protokoll(c, 'einwilligung-widerrufen', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/**
 * Zustimmung auf Papier: nur solange kein Elternteil verbunden ist. Danach
 * entscheiden die Eltern selbst und können das Eingetragene ändern.
 */
kinder.post('/fotos/papier', async (c) => {
	const d = await daten(c);
	const anmerkung = textForm(d.anmerkung, FOTO_ANMERKUNG_MAX);
	if (typeof d.zugestimmt !== 'boolean' || anmerkung === null) return ungueltig(c);
	if (d.fassung !== FOTO_FASSUNG) return c.json({ fehler: 'inzwischen-geaendert' }, 409);
	const id = String(d.id);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`INSERT INTO foto_zustimmungen (kind, seite, zugestimmt, anmerkung, fassung, am, von, papier)
			SELECT k.id, 'eltern', ?6, ?7, ?8, ?9, ?2, 1 FROM kinder k
			WHERE k.id = ?5 AND ?4 IS NOT NULL AND ${LEITET} AND ${AUF_PAPIER} AND ${darfNoch('stammblatt')}
			ON CONFLICT (kind, seite) DO UPDATE SET zugestimmt = excluded.zugestimmt,
				anmerkung = excluded.anmerkung, fassung = excluded.fassung, am = excluded.am,
				von = excluded.von, papier = 1`
		).bind(
			...wer(c.get('ich')),
			id,
			d.zugestimmt ? 1 : 0,
			d.zugestimmt ? anmerkung : '',
			FOTO_FASSUNG,
			Date.now()
		),
		protokoll(c, 'foto-zustimmung', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

/** Foto-Zustimmung (Entscheidung 0029): Jede Seite entscheidet nur für sich, und nur wenn sie zählt. */
kinder.post('/fotos', async (c) => {
	const d = await daten(c);
	const anmerkung = textForm(d.anmerkung, FOTO_ANMERKUNG_MAX);
	if (typeof d.zugestimmt !== 'boolean' || anmerkung === null) return ungueltig(c);
	if (d.fassung !== FOTO_FASSUNG) return c.json({ fehler: 'inzwischen-geaendert' }, 409);
	const id = String(d.id);
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`INSERT INTO foto_zustimmungen AS z (kind, seite, zugestimmt, anmerkung, fassung, am, von)
			SELECT k.id, m.art, ?6, ?7, ?8, ?9, ?2 FROM kinder k
				JOIN kind_konten m ON m.kind = k.id AND m.zugang = ?2
			WHERE k.id = ?5 AND ${FAMILIE}
				AND CASE m.art WHEN 'selbst' THEN ${SELBST_ZAEHLT} ELSE ${ELTERN_ZAEHLEN} END
			ON CONFLICT (kind, seite) DO UPDATE SET zugestimmt = excluded.zugestimmt,
				anmerkung = excluded.anmerkung, fassung = excluded.fassung, am = excluded.am, von = excluded.von, papier = 0`
		).bind(
			...wer(c.get('ich')),
			id,
			d.zugestimmt ? 1 : 0,
			d.zugestimmt ? anmerkung : '',
			FOTO_FASSUNG,
			Date.now()
		),
		protokoll(c, 'foto-zustimmung', id)
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});
