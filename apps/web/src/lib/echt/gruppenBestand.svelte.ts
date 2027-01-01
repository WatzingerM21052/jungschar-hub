import { absageText, kinderHolen, type Bestand } from '../testraum/kinder';
import { kontoHolen, type KontoStand } from '../testraum/konto';
import { geraet } from '../testraum/art';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { bestandMerken } from './anmelden.svelte';
import { kontoVerwaltet } from './offen.svelte';

export type GruppenBestand = ReturnType<typeof gruppenBestand>;

/** Gruppen und Kinder vom Server für eine Seite, samt dem Recht, sie zu verwalten. */
export function gruppenBestand() {
	let daten = $state.raw<Bestand>();
	let konto = $state.raw<KontoStand | null>(null);
	let absage = $state('');
	return {
		get daten() {
			return daten;
		},
		get absage() {
			return absage;
		},
		/** Gruppen, die dieses Konto leitet. */
		get gruppen() {
			return daten?.gruppen.filter((g) => g.leitung) ?? [];
		},
		/** Admin oder Verantwortliche in einer starken Sitzung. */
		get verwaltet() {
			return (
				!!konto?.stark && konto.rollen.some((r) => r.art === 'admin' || r.art === 'verantwortlich')
			);
		},
		async laden(): Promise<void> {
			const [e, k] = await Promise.all([kinderHolen(), kontoHolen()]);
			konto = k;
			// Hat der Admin inzwischen Rechte geändert, stimmen damit auch die Knöpfe.
			if (k && geraet.echt) kontoStand.wert = k;
			absage = absageText(e) ?? '';
			if (e.art !== 'ok') return;
			daten = e.daten;
			if (kontoVerwaltet()) bestandMerken(e.daten);
		}
	};
}
