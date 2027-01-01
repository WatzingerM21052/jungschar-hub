import type { WechselQuelle } from '../gruppe/wechselQuelle';
import { datenAktuellFaellig } from '../verwaltung/einwilligung';
import { demo, glRechtFehlt, wechselVorschlagen, wechselZurueckziehen } from './zustand.svelte';

/** Jahreswechsel im Testbereich. */
export const demoWechselQuelle = (gruppe: string, stichtag: string): WechselQuelle => ({
	get kinder() {
		return demo.kinder;
	},
	get gruppen() {
		return demo.gruppen;
	},
	get wechsel() {
		return demo.wechsel;
	},
	get gesperrt() {
		return glRechtFehlt('wechsel');
	},
	gesendet: (kind, nach) =>
		wechselVorschlagen(kind, gruppe, nach, stichtag, true)
			? undefined
			: 'Der Wechsel ist so nicht möglich.',
	zurueckziehen: async (id) => (wechselZurueckziehen(id) ? undefined : 'Das geht gerade nicht.'),
	datenFaellig: (id) => {
		const k = demo.kinder.find((x) => x.id === id);
		return !!k && datenAktuellFaellig(k, stichtag);
	}
});
