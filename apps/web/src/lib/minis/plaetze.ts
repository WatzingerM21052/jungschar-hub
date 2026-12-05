/**
 * Plätze eines Gottesdienstes für die Zeitleiste im Minis-Plan (Entwurf B,
 * User 5.12.): wer dient, wo eine Vertretung offen ist, und der kurze Stand
 * („5 Minis“, „1 fehlt“, „nur 3 Minis“, „alle“). Dieselbe Rechnung nutzt
 * „Demnächst“, damit beide Ansichten nie auseinanderlaufen.
 */
import { MINDESTENS_JE_WOCHE, type Dienstwoche, type Vertretung } from './dienstwochen';
import { eingeteiltBei } from './gerechtigkeit';
import type { StatusTon } from './status';

export type Platz =
	| { art: 'besetzt'; id: string }
	/** Wer nicht kann, noch ohne bestätigte Vertretung; `vorschlag` wartet auf Bestätigung. */
	| { art: 'offen'; id: string; vorschlag?: string };

export type DienstPlaetze = { plaetze: Platz[]; stand: string; ton: StatusTon };

export function dienstPlaetze(
	woche: Dienstwoche,
	gottesdienstId: string,
	vertretungen: readonly Vertretung[]
): DienstPlaetze {
	if (woche.alle) return { plaetze: [], stand: 'alle', ton: 'alle' };
	const eingeteilt = eingeteiltBei(woche, gottesdienstId, vertretungen);
	const offen = vertretungen.filter(
		(v) =>
			v.dienstwocheId === woche.id &&
			v.gottesdienstId === gottesdienstId &&
			!(v.bestaetigt && v.uebernimmt)
	);
	const offenVon = new Map(offen.map((v) => [v.von, v]));
	const plaetze: Platz[] = eingeteilt.map((id) => {
		const v = offenVon.get(id);
		return v
			? { art: 'offen', id, ...(v.uebernimmt ? { vorschlag: v.uebernimmt } : {}) }
			: { art: 'besetzt', id };
	});
	const fehlen = offen.length;
	const n = eingeteilt.length;
	const [stand, ton]: [string, StatusTon] = fehlen
		? [fehlen === 1 ? '1 fehlt' : `${fehlen} fehlen`, 'fehlt']
		: n < MINDESTENS_JE_WOCHE
			? [`nur ${n} ${n === 1 ? 'Mini' : 'Minis'}`, 'gesucht']
			: [`${n} Minis`, 'gut'];
	return { plaetze, stand, ton };
}
