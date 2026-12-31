/** Woraus man seine Schnellzugriffe wählt (0033): nur, was die Person ohnehin öffnen darf. */
import {
	schnellAn,
	schnellAuswahl,
	schnellWahl,
	type SchnellOrt
} from '../darstellung/schnellzugriffe.svelte';
import { pcKategorien, type NavEintrag } from '../navigation';
import { kontoSicht, navRolle } from './bereich.svelte';
import {
	kachelStandard,
	WERKZEUG_GRUPPEN,
	werkzeuge,
	werkzeugKurz,
	type WerkzeugTon
} from './werkzeuge.svelte';
import type { IconName } from '../icons';

export type Schnellweg = {
	id: string;
	kurz: string;
	icon: IconName;
	pfad: string;
	ton: WerkzeugTon;
};

const TOENE: WerkzeugTon[] = ['petrol', 'ocker', 'gelb', 'gruen'];

function familienWege(): Schnellweg[] {
	const wege = pcKategorien(navRolle(), !!kontoSicht().elternKonto, []).flatMap(
		(b): NavEintrag[] =>
			b.art === 'punkt' ? (b.eintrag.id === 'kalender' ? [b.eintrag] : []) : b.eintraege
	);
	return wege.map((w, i) => ({
		id: w.id,
		kurz: w.label,
		icon: w.icon,
		pfad: w.pfad,
		ton: TOENE[i % TOENE.length]
	}));
}

/** Dialoge des Leitungsraums und reine Suchtreffer sind keine eigenen Seiten. */
const leitungsWege = (): Schnellweg[] =>
	werkzeuge()
		.filter((w) => !w.dialog && !w.nurSuche)
		.map((w) => ({
			id: w.id,
			kurz: werkzeugKurz(w),
			icon: w.icon,
			pfad: w.pfad,
			ton: WERKZEUG_GRUPPEN.find((g) => g.id === w.gruppe)!.ton
		}));

export const schnellOrt = (): SchnellOrt => (navRolle() === 'leitung' ? 'leitung' : 'familie');
export const moeglicheWege = (ort: SchnellOrt): Schnellweg[] =>
	ort === 'leitung' ? leitungsWege() : familienWege();

export function standardWege(ort: SchnellOrt): Schnellweg[] {
	const alle = moeglicheWege(ort);
	const ids =
		ort === 'leitung' ? kachelStandard() : ['kalender', 'aktionen', 'kinder', 'daten', 'minis'];
	return ids.flatMap((id) => alle.find((w) => w.id === id) ?? []).slice(0, 4);
}

/** Was gerade zu sehen ist: die eigene Wahl oder, ausgeschaltet, der Standard. */
export const meineSchnellwege = (ort: SchnellOrt): Schnellweg[] =>
	schnellAuswahl(moeglicheWege(ort), schnellAn() ? schnellWahl(ort) : [], standardWege(ort));
