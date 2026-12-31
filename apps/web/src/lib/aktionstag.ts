/**
 * Karte „Heute“ auf der Seite einer Aktion (0033): was gerade dran ist. Rechnet
 * alles aus Beginn, Ende und Ablauf, es gibt nichts eigens zu pflegen.
 */
import type { AktionDetail } from './demo/aktionen';

export type Aktionstag = {
	lage: 'vorher' | 'laeuft';
	/** „Heute“, bei mehreren Tagen „Heute · Tag 2 von 4“. */
	marke: string;
	zeile: string;
	gross: string;
	danach?: string;
	/** Fortschritt im Ablauf, nur wenn jeder Punkt eine Uhrzeit hat. */
	schritte?: { alle: number; bisher: number };
};

const tagVon = (iso: string) => iso.slice(0, 10);
const uhr = (hhmm: string) => hhmm.replace(/^0/, '');
const TAG = 86_400_000;
const tageZwischen = (a: string, b: string) =>
	Math.round((Date.parse(tagVon(b)) - Date.parse(tagVon(a))) / TAG);

/** „8:30“, „08.30“ oder „8:30 Uhr“ als „08:30“; alles andere ist keine Uhrzeit. */
export function alsUhrzeit(wann: string): string | null {
	const m = /^([01]?\d|2[0-3])[:.]([0-5]\d)(?:\s*Uhr)?$/.exec(wann.trim());
	return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

/** Der Ablauf mit Uhrzeiten, aber nur, wenn er sich ganz auf diesen einen Tag beziehen kann. */
function zeitplan(a: Pick<AktionDetail, 'ablauf' | 'beginn' | 'ende'>) {
	if (tagVon(a.beginn) !== tagVon(a.ende) || !a.ablauf.length) return null;
	const punkte = a.ablauf.map((p) => ({ zeit: alsUhrzeit(p.wann), was: p.was }));
	const passt = punkte.every((p, i) => p.zeit && (i === 0 || punkte[i - 1].zeit! <= p.zeit));
	return passt ? (punkte as { zeit: string; was: string }[]) : null;
}

/** `jetzt` als lokale Zeit „2026-11-07T10:15“. `null`: heute ist nichts, oder es ist schon vorbei. */
export function aktionstag(
	a: Pick<AktionDetail, 'ablauf' | 'beginn' | 'ende' | 'ort'>,
	jetzt: string
): Aktionstag | null {
	const heute = tagVon(jetzt);
	if (heute < tagVon(a.beginn) || jetzt.slice(0, 16) >= a.ende.slice(0, 16)) return null;
	const tage = tageZwischen(a.beginn, a.ende) + 1;
	const marke =
		tage === 1 ? 'Heute' : `Heute · Tag ${tageZwischen(a.beginn, heute) + 1} von ${tage}`;
	const plan = zeitplan(a);
	const schluss = `Ende um ${uhr(a.ende.slice(11, 16))}`;
	const letzterTag = heute === tagVon(a.ende);

	if (jetzt.slice(0, 16) < a.beginn.slice(0, 16)) {
		const letzter = plan && plan.length > 1 ? plan[plan.length - 1] : null;
		return {
			lage: 'vorher',
			marke,
			zeile: `Um ${uhr(a.beginn.slice(11, 16))} geht’s los`,
			gross: plan?.[0].was ?? a.ort,
			danach: letzter ? `Um ${uhr(letzter.zeit)}: ${letzter.was}` : letzterTag ? schluss : undefined
		};
	}
	const zeit = jetzt.slice(11, 16);
	const bisher = plan?.filter((p) => p.zeit <= zeit).length ?? 0;
	if (!plan || bisher === 0)
		return {
			lage: 'laeuft',
			marke,
			zeile: letzterTag ? schluss : 'Läuft gerade',
			gross: a.ort
		};
	const naechster = plan[bisher];
	return {
		lage: 'laeuft',
		marke,
		zeile: `Seit ${uhr(plan[bisher - 1].zeit)}`,
		gross: plan[bisher - 1].was,
		danach: naechster ? `Danach um ${uhr(naechster.zeit)}: ${naechster.was}` : schluss,
		schritte: { alle: plan.length, bisher }
	};
}
