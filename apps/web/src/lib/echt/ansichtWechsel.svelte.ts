import { demo } from '../demo/zustand.svelte';
import { jetztSpeichern, serverStoerung } from '../testraum/abgleich.svelte';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { ansicht, ansichtMerken, inElternansicht, type AnsichtGruppe } from './elternansicht';
import { minisJetztSpeichern } from './minis.svelte';
import { kontoVerwaltet, leitetGruppe } from './offen.svelte';

/** Auch ohne Gruppe: Dann sagt der Dialog, was fehlt. */
export const darfAnsicht = (): boolean =>
	!inElternansicht() && (kontoVerwaltet() || leitetGruppe());

/** Gruppen, deren Elternansicht dieses Konto öffnen darf. Der Server prüft es noch einmal. */
export function ansichtGruppen(): AnsichtGruppe[] {
	if (ansicht.jetzt) return ansicht.jetzt.gruppen;
	if (kontoVerwaltet()) return demo.gruppen.map(({ id, name }) => ({ id, name }));
	if (!leitetGruppe()) return [];
	return (kontoStand.wert?.rollen ?? [])
		.filter((r) => r.art === 'gl')
		.map((r) => ({ id: r.gruppe, name: r.gruppenname }));
}

const NICHT_GEMERKT = 'Dein Browser lässt das gerade nicht zu. Ist er im privaten Modus?';

/**
 * Öffnet die Elternansicht oder wechselt ihre Gruppe. Lädt die App neu. Vorher
 * muss alles gespeichert sein, sonst ginge es dabei verloren. Gibt sonst den Grund zurück.
 */
export async function ansichtOeffnen(
	gruppe: AnsichtGruppe,
	ziel: string
): Promise<string | undefined> {
	if (!ansicht.jetzt) {
		await jetztSpeichern();
		await minisJetztSpeichern();
		if (serverStoerung())
			return 'Es ist noch nicht alles gespeichert. Versuch es gleich noch einmal.';
	}
	const zurueck = ansicht.jetzt?.zurueck ?? location.pathname + location.search;
	if (!ansichtMerken({ gruppe, gruppen: ansichtGruppen(), zurueck })) return NICHT_GEMERKT;
	location.assign(ziel);
}
export function ansichtBeenden(): void {
	const zurueck = ansicht.jetzt?.zurueck ?? '/';
	ansichtMerken(null);
	location.assign(zurueck);
}
