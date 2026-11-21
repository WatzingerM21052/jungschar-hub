import { und } from './dran';
import {
	wartetAufAntwort,
	type ExtraArt,
	type ExtraDienst,
	type ExtraTermin,
	type ProbeArt,
	type ProbenAntwort
} from './extras';

/*
 * „Bitte antworten“ der Familie (Rework P9f2b §0b.3): alles, was eine
 * Antwort der Familie braucht, nach Beginn und Kind sortiert. Reine Logik,
 * die Seite gibt nur die eigenen Minis und die kommenden Termine herein.
 *
 * - Probe/Mini-Stunde: je eigenem Kind ohne Antwort, nicht abgesagt.
 * - Einteilung (P9f2a F7): Meldung eines eigenen Kindes mit `bestaetigt`
 *   und `eingeteilt` (noch ohne „Passt“), Dienst nicht abgesagt.
 * - Ferien-Abfrage (P9f2b §2.2): eine Zeile für die ganze Familie, solange
 *   sie offen ist; `start` ist die Frist. Beantwortet bleibt sie bis zur
 *   Frist zum Ändern stehen, zuletzt und ohne in der Anzahl zu zählen
 *   (Review W1).
 */
export type AntwortSache =
	| {
			art: 'probe';
			id: string;
			terminId: string;
			miniId: string;
			start: string;
			titel: string;
			ort: string;
			probeArt: ProbeArt;
	  }
	| {
			art: 'einteilung';
			id: string;
			terminId: string;
			miniId: string;
			start: string;
			titel: string;
			ort: string;
			extraArt: ExtraArt;
	  }
	| { art: 'ferien'; id: 'ferien'; abfrageId: string; start: string; beantwortet: boolean };

/** Was noch eine Antwort braucht (ohne die schon beantwortete Ferien-Abfrage). */
export const offeneAntworten = (sachen: readonly AntwortSache[]): number =>
	sachen.filter((s) => !(s.art === 'ferien' && s.beantwortet)).length;

export function bitteAntworten(e: {
	minis: readonly string[];
	proben: readonly { termin: ExtraTermin; art: ProbeArt; abgesagt: boolean }[];
	antworten: readonly ProbenAntwort[];
	extras: readonly { extra: ExtraDienst; termin: ExtraTermin; abgesagt: boolean }[];
	/** P9f2b: offene Ferien-Abfrage; `beantwortet`, wenn alle eigenen Minis geantwortet haben. */
	ferien?: { abfrageId: string; frist: string; beantwortet: boolean };
}): AntwortSache[] {
	const sachen: AntwortSache[] = [];
	for (const p of e.proben) {
		if (p.abgesagt) continue;
		const { id: terminId, start, titel, ort } = p.termin;
		for (const miniId of e.minis) {
			if (e.antworten.some((a) => a.terminId === terminId && a.miniId === miniId)) continue;
			sachen.push({
				art: 'probe',
				id: `probe-${terminId}-${miniId}`,
				terminId,
				miniId,
				start,
				titel,
				ort,
				probeArt: p.art
			});
		}
	}
	for (const x of e.extras) {
		if (x.abgesagt) continue;
		const { id: terminId, start, titel, ort } = x.termin;
		for (const m of x.extra.meldungen) {
			if (!wartetAufAntwort(m) || !e.minis.includes(m.miniId)) continue;
			sachen.push({
				art: 'einteilung',
				id: `einteilung-${terminId}-${m.miniId}`,
				terminId,
				miniId: m.miniId,
				start,
				titel,
				ort,
				extraArt: x.extra.art
			});
		}
	}
	if (e.ferien && e.minis.length)
		sachen.push({
			art: 'ferien',
			id: 'ferien',
			abfrageId: e.ferien.abfrageId,
			start: e.ferien.frist,
			beantwortet: e.ferien.beantwortet
		});
	const kind = (s: AntwortSache) => (s.art === 'ferien' ? '' : s.miniId);
	const erledigt = (s: AntwortSache) => (s.art === 'ferien' && s.beantwortet ? 1 : 0);
	return sachen.sort(
		(a, b) =>
			erledigt(a) - erledigt(b) || a.start.localeCompare(b.start) || kind(a).localeCompare(kind(b))
	);
}

const wann = (tage: number) => (tage <= 0 ? 'heute' : tage === 1 ? 'morgen' : `in ${tage} Tagen`);

/**
 * Untertitel der Familien-Seite: „Jonas ist in 2 Tagen dran · 2 Sachen
 * brauchen eine Antwort“, „Du bist morgen dran“, „Gerade ist nichts zu tun.“
 * `dran.namen`: Vornamen der eigenen Minis, die dran sind (bei Eltern bzw.
 * mehreren Minis); leer oder ohne `fuerKind` die du-Form. `tage` zählt bis
 * zum nächsten eigenen Gottesdienst bzw. Wochenbeginn (0 = heute).
 */
export function familienSatz(e: {
	dran?: { namen?: readonly string[]; tage: number };
	antworten: number;
	fuerKind: boolean;
}): string {
	const teile: string[] = [];
	if (e.dran) {
		const namen = e.fuerKind ? (e.dran.namen ?? []) : [];
		const wer = namen.length ? `${und(namen)} ${namen.length > 1 ? 'sind' : 'ist'}` : 'Du bist';
		teile.push(`${wer} ${wann(e.dran.tage)} dran`);
	}
	if (e.antworten > 0)
		teile.push(
			e.antworten === 1
				? '1 Sache braucht eine Antwort'
				: `${e.antworten} Sachen brauchen eine Antwort`
		);
	return teile.length ? teile.join(' · ') : 'Gerade ist nichts zu tun.';
}
