import { alterAm } from '../../web/src/lib/verwaltung/stammblatt';
import { IST_LEITUNG, darfNoch, leitetGruppe, tagVor, wer } from './kindrechte';
import { daten, eingeloggt, kennung, protokoll, ungueltig, weg, type C } from './mitKonto';

/*
 * Gruppenwechsel vorschlagen und annehmen (Entscheidung 0039). Die alte Leitung
 * schlägt vor, die neue entscheidet. Sie darf das Kind vorher noch nicht sehen,
 * bekommt hier also nur Name und Alter.
 */
export const wechsel = eingeloggt();

const DARF_VON = `(${leitetGruppe('w.von')} AND ${darfNoch('wechsel')})`;
const DARF_NACH = `(${leitetGruppe('w.nach')} AND ${darfNoch('wechsel')})`;

/** Offene Vorschläge der eigenen Gruppen, dazu alle Gruppen als mögliches Ziel. */
wechsel.get('/', async (c) => {
	const db = c.env.DB;
	const ich = wer(c.get('ich'));
	const [gruppen, offen] = await Promise.all([
		db
			.prepare(
				`SELECT g.id, g.name, g.symbol, g.alter_von AS alterVon, g.alter_bis AS alterBis
				FROM gruppen g WHERE g.raum = ?1 AND ${IST_LEITUNG} ORDER BY g.name, g.id`
			)
			.bind(...ich.slice(0, 3))
			.all(),
		db
			.prepare(
				`SELECT w.id, w.kind, w.von, w.nach, w.am, coalesce(z.name, '') AS vonName,
					k.vorname, k.nachname, k.geburtsdatum
				FROM gruppen_wechsel w JOIN kinder k ON k.id = w.kind AND k.raum = ?1
				LEFT JOIN zugaenge z ON z.id = w.vorgeschlagen_von
				WHERE ${leitetGruppe('w.von')} OR ${leitetGruppe('w.nach')} ORDER BY w.am, w.id`
			)
			.bind(...ich.slice(0, 3))
			.all<Record<string, unknown> & { geburtsdatum: string | null }>()
	]);
	const heute = tagVor(0);
	return c.json({
		gruppen: gruppen.results,
		wechsel: offen.results.map(({ geburtsdatum, ...w }) => ({
			...w,
			alter: geburtsdatum ? alterAm(geburtsdatum, heute) : null
		}))
	});
});

wechsel.post('/vorschlagen', async (c) => {
	const d = await daten(c);
	const [kind, von, nach] = [kennung(d.kind), kennung(d.von), kennung(d.nach)];
	if (!kind || !von || !nach || von === nach) return ungueltig(c);
	const db = c.env.DB;
	const ich = wer(c.get('ich')).slice(0, 3);
	const darf = `${leitetGruppe('?4')} AND ${darfNoch('wechsel')}`;
	const erlaubt = await db
		.prepare(`SELECT 1 WHERE ${darf}`)
		.bind(...ich, von)
		.first();
	if (!erlaubt) return weg(c);
	const [r] = await db.batch([
		db
			.prepare(
				`INSERT OR IGNORE INTO gruppen_wechsel (id, kind, von, nach, am, vorgeschlagen_von)
				SELECT ?7, k.id, ?4, z.id, ?8, ?2 FROM kinder k JOIN gruppen z ON z.id = ?6 AND z.raum = ?1
				WHERE k.id = ?5 AND k.raum = ?1 AND k.status = 'aktiv' AND k.weg_am IS NULL AND ${darf}
					AND EXISTS (SELECT 1 FROM kind_gruppen x WHERE x.kind = k.id AND x.gruppe = ?4)
					AND NOT EXISTS (SELECT 1 FROM kind_gruppen x WHERE x.kind = k.id AND x.gruppe = ?6)`
			)
			.bind(...ich, von, kind, nach, crypto.randomUUID(), Date.now()),
		protokoll(c, 'wechsel-vorgeschlagen', kind, { gruppe: nach })
	]);
	return r.meta.changes ? c.json({ ok: true }) : c.json({ fehler: 'inzwischen-geaendert' }, 409);
});

/** Der Vorschlag, wenn dieses Konto ihn beantworten darf. Sonst gibt es ihn nicht. */
const holen = (c: C, id: string, darf: string) =>
	c.env.DB.prepare(`SELECT w.kind, w.nach FROM gruppen_wechsel w WHERE w.id = ?4 AND ${darf}`)
		.bind(...wer(c.get('ich')).slice(0, 3), id)
		.first<{ kind: string; nach: string }>();

wechsel.post('/annehmen', async (c) => {
	const id = kennung((await daten(c)).id);
	if (!id) return ungueltig(c);
	const w = await holen(c, id, DARF_NACH);
	if (!w) return weg(c);
	const werte = [...wer(c.get('ich')).slice(0, 3), id] as const;
	const MEINER = `FROM gruppen_wechsel w WHERE w.id = ?4 AND ${DARF_NACH}`;
	const db = c.env.DB;
	const [, r] = await db.batch([
		// Erst dazu, dann heraus: Mit der alten Gruppe verschwindet auch der Vorschlag.
		db
			.prepare(`INSERT OR IGNORE INTO kind_gruppen (kind, gruppe) SELECT w.kind, w.nach ${MEINER}`)
			.bind(...werte),
		db
			.prepare(`DELETE FROM kind_gruppen WHERE (kind, gruppe) IN (SELECT w.kind, w.von ${MEINER})`)
			.bind(...werte),
		protokoll(c, 'wechsel-angenommen', w.kind, { gruppe: w.nach })
	]);
	return r.meta.changes ? c.json({ ok: true }) : weg(c);
});

for (const [pfad, darf, aktion] of [
	['/ablehnen', DARF_NACH, 'wechsel-abgelehnt'],
	['/zurueckziehen', DARF_VON, 'wechsel-zurueckgezogen']
] as const)
	wechsel.post(pfad, async (c) => {
		const id = kennung((await daten(c)).id);
		if (!id) return ungueltig(c);
		const w = await holen(c, id, darf);
		if (!w) return weg(c);
		const [r] = await c.env.DB.batch([
			c.env.DB.prepare(`DELETE FROM gruppen_wechsel AS w WHERE w.id = ?4 AND ${darf}`).bind(
				...wer(c.get('ich')).slice(0, 3),
				id
			),
			protokoll(c, aktion, w.kind, { gruppe: w.nach })
		]);
		return r.meta.changes ? c.json({ ok: true }) : weg(c);
	});
