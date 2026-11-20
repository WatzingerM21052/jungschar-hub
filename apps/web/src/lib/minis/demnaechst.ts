import type { IconName } from '#lib/icons.ts';
import {
	MINDESTENS_JE_WOCHE,
	tagPlus,
	wochenBeginn,
	wochenEnde,
	type Dienstwoche,
	type Gottesdienst,
	type Vertretung
} from './dienstwochen';
import { bestaetigte, type ExtraDienst, type ExtraTermin, type ProbeArt } from './extras';
import { eingeteiltBei } from './gerechtigkeit';
import { EXTRA_ICON, GOTTESDIENST_ICON, PROBE_ICON } from './symbole';

/*
 * „Demnächst“ im Reiter „Heute“ der Leitung (Rework P9f2b §0b.2): eine
 * Zeitleiste der nächsten drei Wochen, gruppiert nach Dienstwoche. Reine
 * Logik ohne Zustand, `heute` kommt von außen. Ersetzt „Die nächsten
 * Wochen“ und den Abschnitt „Extra-Dienste & Proben“.
 *
 * - Fenster: Gottesdienste mit Tag in [heute, heute + tage), Standard 21
 *   Tage. Extra-Dienste und Proben immer alle kommenden (Review K1, auch
 *   abgesagte bis zum Termin); was nach dem Fenster liegt, steht in einer
 *   letzten Gruppe „Später“ (`spaeter`), nach Datum.
 * - Gruppe = Dienstwoche des Termins; nur Wochen mit Terminen. Titel mit
 *   Team (`teams`) bzw. „für alle“; ohne veröffentlichte Woche nur der
 *   Zeitraum.
 * - Gottesdienste nur in veröffentlichten Wochen: „{n} Minis“ (gut), unter
 *   `MINDESTENS_JE_WOCHE` „nur {n} Minis“ (gesucht), Woche für alle „alle“.
 *   Offene Abmeldungen ohne bestätigten Ersatz gehen vor: „1 fehlt“ bzw.
 *   „2 fehlen“ (fehlt, Review S1).
 * - Extra-Dienst „{bestätigt} von {gesucht}“, gesucht bis voll, dann gut.
 * - Probe „{n} kommen“ bzw. „1 kommt“ (gut). Abgesagt: „abgesagt“.
 * - Gleicher Beginn: Gottesdienst vor Probe vor Extra, dann nach `id`.
 */
export const DEMNAECHST_TAGE = 21;

type StatusTon = 'wartet' | 'gesucht' | 'fehlt' | 'gut' | 'alle' | 'abgesagt';
type PlanGottesdienst = Gottesdienst & { ort: string };

export type DemnaechstEintrag = {
	id: string;
	start: string;
	titel: string;
	icon: IconName;
	stand: string;
	ton: StatusTon;
	abgesagt: boolean;
} & (
	| { art: 'gottesdienst'; wocheId: string }
	| { art: 'extra'; terminId: string }
	| { art: 'probe'; terminId: string }
);
export type DemnaechstGruppe = {
	beginn: string;
	titel: string;
	eintraege: DemnaechstEintrag[];
	/** Die letzte Gruppe „Später“: Extra-Dienste und Proben nach dem Fenster. */
	spaeter?: true;
};

// Kurz wie im Entwurf, ohne Punkt („Nov“, „Dez“, „Jän“).
const MONAT = [
	'Jän',
	'Feb',
	'März',
	'Apr',
	'Mai',
	'Juni',
	'Juli',
	'Aug',
	'Sept',
	'Okt',
	'Nov',
	'Dez'
];
const tag = (iso: string) => Number(iso.slice(8, 10));
const monat = (iso: string) => MONAT[Number(iso.slice(5, 7)) - 1];

/** „Woche 22.–28. Nov · Team 1“, „Woche 29. Nov–5. Dez · für alle“. */
export function gruppenTitel(beginn: string, team?: number, alle?: boolean): string {
	const ende = wochenEnde(beginn);
	const zeitraum =
		beginn.slice(0, 7) === ende.slice(0, 7)
			? `${tag(beginn)}.–${tag(ende)}. ${monat(ende)}`
			: `${tag(beginn)}. ${monat(beginn)}–${tag(ende)}. ${monat(ende)}`;
	const zusatz = alle ? ' · für alle' : team ? ` · Team ${team}` : '';
	return `Woche ${zeitraum}${zusatz}`;
}

const RANG: Record<DemnaechstEintrag['art'], number> = { gottesdienst: 0, probe: 1, extra: 2 };

export function demnaechst(e: {
	heute: string;
	tage?: number;
	wochen: readonly Dienstwoche[];
	gottesdienste: readonly PlanGottesdienst[];
	vertretungen: readonly Vertretung[];
	teams: ReadonlyMap<string, number>;
	extras: readonly { extra: ExtraDienst; termin: ExtraTermin; abgesagt: boolean }[];
	proben: readonly { termin: ExtraTermin; art: ProbeArt; abgesagt: boolean; kommen: number }[];
}): DemnaechstGruppe[] {
	const bis = tagPlus(e.heute, e.tage ?? DEMNAECHST_TAGE);
	const imFenster = (start: string) => start.slice(0, 10) >= e.heute && start.slice(0, 10) < bis;
	const kommt = (start: string) => start.slice(0, 10) >= e.heute;
	const veroeffentlicht = e.wochen.filter((w) => w.veroeffentlicht);
	const wocheAm = (beginn: string) => veroeffentlicht.find((w) => w.beginn === beginn);
	const eintraege: DemnaechstEintrag[] = [];

	for (const g of e.gottesdienste) {
		if (!imFenster(g.start)) continue;
		const w = wocheAm(wochenBeginn(g.start));
		if (!w) continue;
		const n = eingeteiltBei(w, g.id, e.vertretungen).length;
		const fehlen = e.vertretungen.filter(
			(v) =>
				v.dienstwocheId === w.id && v.gottesdienstId === g.id && !(v.bestaetigt && v.uebernimmt)
		).length;
		const [stand, ton]: [string, StatusTon] = w.alle
			? ['alle', 'alle']
			: fehlen
				? [fehlen === 1 ? '1 fehlt' : `${fehlen} fehlen`, 'fehlt']
				: n < MINDESTENS_JE_WOCHE
					? [`nur ${n} ${n === 1 ? 'Mini' : 'Minis'}`, 'gesucht']
					: [`${n} Minis`, 'gut'];
		eintraege.push({
			art: 'gottesdienst',
			wocheId: w.id,
			id: g.id,
			start: g.start,
			titel: g.titel,
			icon: GOTTESDIENST_ICON,
			stand,
			ton,
			abgesagt: false
		});
	}
	for (const x of e.extras) {
		if (!kommt(x.termin.start)) continue;
		const dabei = bestaetigte(x.extra).length;
		const [stand, ton]: [string, StatusTon] = x.abgesagt
			? ['abgesagt', 'abgesagt']
			: [`${dabei} von ${x.extra.gesucht}`, dabei >= x.extra.gesucht ? 'gut' : 'gesucht'];
		eintraege.push({
			art: 'extra',
			terminId: x.termin.id,
			id: x.termin.id,
			start: x.termin.start,
			titel: x.termin.titel,
			icon: EXTRA_ICON[x.extra.art],
			stand,
			ton,
			abgesagt: x.abgesagt
		});
	}
	for (const p of e.proben) {
		if (!kommt(p.termin.start)) continue;
		const [stand, ton]: [string, StatusTon] = p.abgesagt
			? ['abgesagt', 'abgesagt']
			: [p.kommen === 1 ? '1 kommt' : `${p.kommen} kommen`, 'gut'];
		eintraege.push({
			art: 'probe',
			terminId: p.termin.id,
			id: p.termin.id,
			start: p.termin.start,
			titel: p.termin.titel,
			icon: PROBE_ICON[p.art],
			stand,
			ton,
			abgesagt: p.abgesagt
		});
	}

	eintraege.sort(
		(a, b) =>
			a.start.localeCompare(b.start) || RANG[a.art] - RANG[b.art] || a.id.localeCompare(b.id)
	);
	const gruppen = new Map<string, DemnaechstGruppe>();
	const spaeter: DemnaechstGruppe = { beginn: bis, titel: 'Später', eintraege: [], spaeter: true };
	for (const x of eintraege) {
		if (x.start.slice(0, 10) >= bis) {
			spaeter.eintraege.push(x);
			continue;
		}
		const beginn = wochenBeginn(x.start);
		let g = gruppen.get(beginn);
		if (!g) {
			const w = wocheAm(beginn);
			g = { beginn, titel: gruppenTitel(beginn, w && e.teams.get(w.id), w?.alle), eintraege: [] };
			gruppen.set(beginn, g);
		}
		g.eintraege.push(x);
	}
	return [...gruppen.values(), ...(spaeter.eintraege.length ? [spaeter] : [])];
}
