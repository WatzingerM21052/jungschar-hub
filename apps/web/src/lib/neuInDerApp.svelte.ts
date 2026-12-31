/**
 * Was davon auf diesem Gerät schon gesehen ist (0033). Beim allerersten Start
 * gilt alles als gesehen, damit neue Konten keinen Stapel alter Hinweise bekommen.
 */
import { designSicht } from './demo/bereich.svelte';
import { mitOffenemWeg } from './echt/offen.svelte';
import { demoJetzt } from './demo/zustand.svelte';
import { tagSchluessel } from './kalender';
import { APP_NEUHEITEN, neuheitenFuer, type AppNeuheit } from './neuInDerApp';
import { geraet } from './testraum/art';

export const NEU_SCHLUESSEL = 'jh.neu-gesehen';
const neuester = APP_NEUHEITEN.reduce((m, n) => (n.seit > m ? n.seit : m), '');

function merken(tag: string): void {
	try {
		localStorage.setItem(NEU_SCHLUESSEL, tag);
	} catch {
		/* nur für die Sitzung */
	}
}
function laden(): string {
	try {
		const roh = localStorage.getItem(NEU_SCHLUESSEL);
		if (roh && /^\d{4}-\d\d-\d\d$/.test(roh)) return roh;
	} catch {
		return neuester;
	}
	merken(neuester);
	return neuester;
}

const stand = $state({ gesehen: laden(), offen: false });

/** Den Stand am Gerät neu lesen (nur für Tests nötig). */
export function neuheitenStandLesen(): void {
	stand.gesehen = laden();
	stand.offen = false;
}

/** Die Liste für die angemeldete Person; Wege, die es für sie nicht gibt, fallen weg. */
export function meineNeuheiten(): AppNeuheit[] {
	return neuheitenFuer({ ...designSicht(), echt: geraet.echt }, tagSchluessel(demoJetzt())).map(
		(n) => {
			if (!n.pfad) return n;
			const weg = mitOffenemWeg([{ pfad: n.pfad }])[0]?.pfad;
			return { ...n, pfad: weg };
		}
	);
}
export const ungeseheneNeuheiten = (): AppNeuheit[] =>
	meineNeuheiten().filter((n) => n.seit > stand.gesehen);

export function neuheitenGesehen(): void {
	stand.gesehen = neuester;
	merken(neuester);
}
export const neuheitenOffen = (): boolean => stand.offen;
export function neuheitenZeigen(offen: boolean): void {
	stand.offen = offen;
	if (offen) neuheitenGesehen();
}
