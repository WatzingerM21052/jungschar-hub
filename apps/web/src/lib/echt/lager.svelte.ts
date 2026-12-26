import type { KuechenZahlen } from '../kueche';
import { uebersichtHolen } from '../testraum/einladungen';
import { fehlerText } from '../testraum/konto';
import { kuechenZahlenHolen } from '../testraum/kueche';

/*
 * Was die Lagerplanung echter Konten vom Server braucht (Entscheidung 0022):
 * Zahlen für die Küche und die Namen der Leitung. Nichts davon kommt in den
 * Demo-Zustand oder in den Datensatz des Lagers, dort stehen nur Kennungen.
 */
export type Person = { id: string; name: string };
type Zahlen =
	{ stand: 'laedt' } | { stand: 'ok'; daten: KuechenZahlen } | { stand: 'fehler'; text: string };

const kueche = $state<Record<string, Zahlen>>({});
const team = $state<{ da: Person[] | null }>({ da: null });

export async function lagerKuecheLaden(aktion: string): Promise<void> {
	kueche[aktion] ??= { stand: 'laedt' };
	const e = await kuechenZahlenHolen(aktion);
	// Auch frühere Zahlen gelten dann nicht mehr: Eine neue Allergie könnte fehlen.
	kueche[aktion] =
		e.art === 'ok' ? { stand: 'ok', daten: e.daten } : { stand: 'fehler', text: fehlerText(e) };
}
export async function lagerTeamLaden(): Promise<void> {
	const e = await uebersichtHolen();
	if (e.art !== 'ok') return;
	team.da = e.daten.konten
		.filter((k) => k.rollen.some((r) => ['admin', 'verantwortlich', 'gl'].includes(r.art)))
		.map((k) => ({ id: k.id, name: k.name }));
}

export const lagerKueche = (aktion: string): Zahlen => kueche[aktion] ?? { stand: 'laedt' };
/** `null`: noch nicht geladen oder nicht erreichbar. */
export const lagerTeam = (): readonly Person[] | null => team.da;

/** Nur für Tests. */
export function lagerServerSetzen(aktion: string, z: Zahlen, leute: Person[] | null): void {
	kueche[aktion] = z;
	team.da = leute;
}
