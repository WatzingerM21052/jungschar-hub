/**
 * Adventkalender (Entscheidung 0053): Jedes Jahr mischt sich aus dem Vorrat von
 * selbst ein neuer Kalender, auf allen Geräten derselbe. Innerhalb von vier
 * Jahren kommt nichts zweimal.
 */
import type { IconName } from './icons';
import {
	gutes,
	heiligabend,
	machMit,
	nikolaus,
	raetsel,
	wissen,
	type TuerInhalt
} from './adventVorrat';

export type Tuer = TuerInhalt & { tag: number; art: string; icon: IconName };
/** So viele Türchen jeder Art gibt es im Jahr, dazu Nikolaus und Heiligabend. */
export const JE_JAHR = { raetsel: 6, gutes: 6, wissen: 5, machMit: 5 } as const;

/** Kleiner Zufall mit festem Start (mulberry32): gleiche Zahl, gleiche Reihenfolge. */
function gemischt<T>(liste: readonly T[], start: number): T[] {
	let a = start >>> 0;
	const zufall = () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
	const aus = [...liste];
	for (let i = aus.length - 1; i > 0; i--) {
		const j = Math.floor(zufall() * (i + 1));
		[aus[i], aus[j]] = [aus[j], aus[i]];
	}
	return aus;
}
/** Der Anteil dieses Jahres. Die Einteilung bleibt fest, sonst käme etwas zu früh wieder. */
function anteil<T>(vorrat: readonly T[], anzahl: number, jahr: number): T[] {
	const jahre = Math.floor(vorrat.length / anzahl);
	const n = jahr % jahre;
	return gemischt(vorrat, 24).slice(n * anzahl, (n + 1) * anzahl);
}

export function adventkalender(jahr: number): Tuer[] {
	const mit = (v: TuerInhalt[], n: number, art: string, icon: IconName) =>
		anteil(v, n, jahr).map((i) => ({ ...i, art, icon }));
	const bunt = gemischt(
		[
			...mit(raetsel, JE_JAHR.raetsel, 'Rätsel', 'search'),
			...mit(gutes, JE_JAHR.gutes, 'Gutes tun', 'hand-heart'),
			...mit(wissen, JE_JAHR.wissen, 'Schon gewusst?', 'book-open'),
			...mit(machMit, JE_JAHR.machMit, 'Mach mit', 'sparkles')
		],
		jahr
	);
	const fest = (v: TuerInhalt[], icon: IconName) => mit(v, 1, 'Heute', icon)[0];
	return Array.from({ length: 24 }, (_, i) => {
		const tag = i + 1;
		if (tag === 6) return { tag, ...fest(nikolaus, 'star') };
		if (tag === 24) return { tag, ...fest(heiligabend, 'star') };
		return { tag, ...bunt[tag < 6 ? i : i - 1] };
	});
}
