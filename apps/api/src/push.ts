import type { Context } from 'hono';
import { hierAbdruck } from './konto';
import { daten, eingeloggt, ungueltig, type C } from './mitKonto';
import { jetztInWien } from './minisLage';
import { pushAdresse, pushSchluessel } from './pushSenden';
import { istThema, THEMEN, type Thema } from './pushWahl';
import { BETRIEB } from './rollen';

/* Nachrichten aufs Handy ein- und ausschalten (Entscheidung 0055), je Gerät. */
const hier = (c: C) => hierAbdruck(c as unknown as Context);

export const push = eingeloggt();
push.use('*', async (c, next) => {
	const { raum, testkonto } = c.get('ich');
	return raum === BETRIEB && !testkonto ? next() : c.json({ fehler: 'kein-zutritt' }, 403);
});

/** Ohne Schlüssel am Server zeigt die App nichts davon an. */
push.get('/', async (c) => {
	const s = pushSchluessel(c.env);
	if (!s) return c.json({ moeglich: false });
	const r = await c.env.DB.prepare(
		`SELECT (SELECT adresse FROM push_geraete WHERE sitzung = ?2 AND zugang = ?1) AS adresse,
			(SELECT json_group_object(thema, an) FROM push_wahl WHERE zugang = ?1) AS wahl`
	)
		.bind(c.get('ich').id, await hier(c))
		.first<{ adresse: string | null; wahl: string }>();
	const wahl = JSON.parse(r!.wahl) as Partial<Record<Thema, number>>;
	return c.json({
		...{ moeglich: true, schluessel: s.oeffentlich },
		adresse: r!.adresse,
		themen: Object.fromEntries(
			Object.entries(THEMEN).map(([t, an]) => [t, !!(wahl[t as Thema] ?? an)])
		)
	});
});

/** Dasselbe Gerät unter einem anderen Konto: Das neue ersetzt das alte. */
push.post('/an', async (c) => {
	const adresse = pushAdresse((await daten(c)).adresse);
	if (!adresse) return ungueltig(c);
	const { id, stark } = c.get('ich');
	const sitzung = await hier(c);
	await c.env.DB.batch([
		c.env.DB.prepare(
			'DELETE FROM push_geraete WHERE (sitzung = ?1 AND adresse <> ?2) OR (adresse = ?2 AND zugang <> ?3)'
		).bind(sitzung, adresse, id),
		c.env.DB.prepare(
			`INSERT INTO push_geraete (adresse, zugang, sitzung, stark, erstellt) VALUES (?1, ?2, ?3, ?4, ?5)
			ON CONFLICT (adresse) DO UPDATE SET sitzung = excluded.sitzung, stark = excluded.stark, fehler = 0`
		).bind(adresse, id, sitzung, stark ? 1 : 0, Date.now())
	]);
	return c.json({ ok: true });
});

push.post('/aus', async (c) => {
	await c.env.DB.prepare('DELETE FROM push_geraete WHERE sitzung = ?1')
		.bind(await hier(c))
		.run();
	return c.json({ ok: true });
});

/** Gilt fürs ganze Konto, also auf jedem seiner Geräte. */
push.post('/thema', async (c) => {
	const { thema, an } = await daten(c);
	if (!istThema(thema) || typeof an !== 'boolean') return ungueltig(c);
	await c.env.DB.prepare('INSERT OR REPLACE INTO push_wahl (zugang, thema, an) VALUES (?1, ?2, ?3)')
		.bind(c.get('ich').id, thema, an ? 1 : 0)
		.run();
	return c.json({ ok: true });
});

/** Das Gerät wurde geweckt und fragt, was es zeigen soll. Jede Nachricht kommt je Gerät einmal. */
push.post('/neues', async (c) => {
	const werte = [await hier(c), jetztInWien()] as const;
	const MEINE = `z.adresse = (SELECT adresse FROM push_geraete WHERE sitzung = ?1) AND z.gezeigt = 0
		AND m.bis > ?2`;
	const [r] = await c.env.DB.batch([
		c.env.DB.prepare(
			`SELECT m.nr, m.titel, m.text, m.weg FROM push_zustellung z JOIN push_meldungen m ON m.nr = z.nr
			WHERE ${MEINE} ORDER BY m.nr`
		).bind(...werte),
		c.env.DB.prepare(
			`UPDATE push_zustellung AS z SET gezeigt = 1 WHERE EXISTS (
				SELECT 1 FROM push_meldungen m WHERE m.nr = z.nr AND ${MEINE})`
		).bind(...werte)
	]);
	return c.json({ meldungen: r.results });
});
