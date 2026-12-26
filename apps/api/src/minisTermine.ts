import { Hono } from 'hono';
import { grenzen } from '../../web/src/lib/eingaben';
import type { ProbeArt } from '../../web/src/lib/minis/extras';
import { FUEHRT_MINIS, wer } from './kindrechte';
import { MINIS_TERMIN } from './minisLage';
import { veraltet } from './minisSpeichern';
import { daten, kennung, ungueltig, weg, type MitIch } from './mitKonto';
import { schreiben, type Aenderung } from './testraum';

/*
 * Extra-Dienste und Proben stehen im Kalender. Den führt sonst nur die
 * Verwaltung, darum dürfen die Minis-Verantwortlichen hier genau diese
 * Termine anlegen, verschieben, absagen und löschen, sonst keinen.
 */
export const minisTermine = new Hono<MitIch>();

type Eingabe = {
	id: string;
	start: string;
	ende: string | null;
	titel: string;
	ort: string;
	probe: ProbeArt | null;
	abgesagt: boolean;
};
type Vorhanden = { stand: number; pos: number; json: string; geloescht: number; darf: number };

const HOECHSTENS = 50;
const ZEIT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const text = (x: unknown, laenge: number): x is string =>
	typeof x === 'string' && !!x.trim() && x.length <= laenge;

function eingabe(x: unknown): Eingabe | null {
	const e = (x ?? {}) as Record<string, unknown>;
	const ok =
		kennung(e.id) &&
		ZEIT.test(String(e.start)) &&
		(e.ende === null || ZEIT.test(String(e.ende))) &&
		text(e.titel, grenzen.titel) &&
		text(e.ort, grenzen.ort) &&
		[null, 'probe', 'ministunde'].includes(e.probe as string | null) &&
		typeof e.abgesagt === 'boolean';
	return ok ? (e as Eingabe) : null;
}

minisTermine.post('/termine', async (c) => {
	const d = await daten(c);
	if (!Array.isArray(d.termine) || !Array.isArray(d.weg)) return ungueltig(c);
	const setzen = d.termine.map(eingabe);
	const loeschen = d.weg.map(kennung);
	const ids = [...setzen.map((t) => t?.id), ...loeschen];
	if (ids.length > HOECHSTENS || ids.some((id) => !id) || new Set(ids).size < ids.length)
		return ungueltig(c);

	const db = c.env.DB;
	const [raum, zugang, stark] = wer(c.get('ich'));
	const liste = JSON.stringify(ids);
	const [recht, da, hoechste] = await db.batch<Record<string, unknown>>([
		db
			.prepare(
				`SELECT ${FUEHRT_MINIS} AS fuehrt, (SELECT epoche FROM raeume WHERE raum = ?1) AS epoche`
			)
			.bind(raum, zugang, stark),
		db
			.prepare(
				`SELECT s.sammlung, s.id, s.stand, s.pos, s.json, s.geloescht,
					s.geloescht = 1 OR s.sammlung = 'abgesagt' OR ${MINIS_TERMIN} AS darf
				FROM saetze s WHERE s.raum = ?1 AND s.sammlung IN ('termine', 'abgesagt')
					AND s.id IN (SELECT value FROM json_each(?2))`
			)
			.bind(raum, liste),
		db
			.prepare(
				`SELECT sammlung, max(pos) AS pos FROM saetze
				WHERE raum = ?1 AND sammlung IN ('termine', 'abgesagt') GROUP BY sammlung`
			)
			.bind(raum)
	]);
	if (!recht.results[0].fuehrt) return weg(c);
	const vorhanden = new Map(
		(da.results as (Vorhanden & { sammlung: string; id: string })[]).map((s) => [
			`${s.sammlung} ${s.id}`,
			s
		])
	);
	if ([...vorhanden.values()].some((s) => !s.darf)) return weg(c);

	const ende = new Map(hoechste.results.map((h) => [h.sammlung, Number(h.pos)]));
	const aenderungen: Aenderung[] = [];
	const setze = (s: string, id: string, wert: unknown) => {
		const alt = vorhanden.get(`${s} ${id}`);
		const j = wert === null ? null : JSON.stringify(wert);
		if (alt && !alt.geloescht ? alt.json === j : j === null) return;
		const pos = alt?.pos ?? (ende.get(s) ?? 0) + 1;
		ende.set(s, Math.max(pos, ende.get(s) ?? 0));
		aenderungen.push({ s, id, pos, j, basis: alt?.stand ?? 0 });
	};
	for (const { id, start, ende: bis, titel, ort, probe, abgesagt } of setzen as Eingabe[]) {
		const alt = JSON.parse(vorhanden.get(`termine ${id}`)?.json ?? 'null') as { hinweis?: string };
		setze('termine', id, {
			...{ id, start, ...(bis ? { ende: bis } : {}), titel: titel.trim(), ort: ort.trim() },
			...{ gruppe: 'minis', ...(probe ? { probe } : { extra: true }) },
			...(alt?.hinweis ? { hinweis: alt.hinweis } : {})
		});
		setze('abgesagt', id, abgesagt ? id : null);
	}
	for (const id of loeschen as string[]) {
		setze('termine', id, null);
		setze('abgesagt', id, null);
	}
	if (!aenderungen.length) return c.json({ ok: true });
	const e = await schreiben(db, raum, Number(recht.results[0].epoche ?? 1), aenderungen);
	return e.art === 'ok' && e.abgelehnt === '[]' ? c.json({ ok: true }) : veraltet(c);
});
