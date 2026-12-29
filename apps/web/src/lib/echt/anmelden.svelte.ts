import { demo } from '../demo/zustand.svelte';
import { sitzung } from '../demo/sitzung.svelte';
import { kinderHolen, type Bestand, type Gruppe } from '../testraum/kinder';
import type { KontoStand } from '../testraum/konto';
import { kontoStand } from '../testraum/kontoStand.svelte';
import type { Verwaltungsgruppe } from '../verwaltung/modell';
import { personVon, rolleVon } from './identitaet';

/**
 * Ohne Altersangabe gilt eine Gruppe für alle. Als Leitung steht hier nur das
 * eigene Konto (`eigeneGruppen`), die der anderen kennt nur die Verwaltung.
 */
const alsGruppe = (g: Gruppe, ich: KontoStand | null | undefined): Verwaltungsgruppe => ({
	id: g.id,
	name: g.name,
	symbol: g.symbol || undefined,
	alterVon: g.alterVon ?? 0,
	alterBis: g.alterBis ?? 99,
	leitung: ich?.rollen.some((r) => r.art === 'gl' && r.gruppe === g.id) ? [ich.id] : []
});

/** Nur Zahlen: Namen und Daten der Kinder bleiben auf ihren Seiten. */
const gezaehlt = $state<{ kinder: number; je: Record<string, number> }>({ kinder: 0, je: {} });
export const kinderAmServer = (): number => gezaehlt.kinder;
export const kinderInGruppe = (gruppe: string): number => gezaehlt.je[gruppe] ?? 0;

/** Merkt sich Gruppen (z. B. für neue Termine) und die Zahl der aktiven Kinder. */
export function bestandMerken({ gruppen, kinder }: Bestand): void {
	demo.gruppen = gruppen.map((g) => alsGruppe(g, kontoStand.wert));
	const aktiv = kinder.filter((k) => k.leitung && k.status === 'aktiv');
	gezaehlt.kinder = aktiv.length;
	gezaehlt.je = Object.fromEntries(
		gruppen.map((g) => [g.id, aktiv.filter((k) => k.gruppen.includes(g.id)).length])
	);
}

/** `false`: Der Server ist gerade nicht erreichbar. */
export async function gruppenLaden(): Promise<boolean> {
	const e = await kinderHolen();
	if (e.art === 'ok') bestandMerken(e.daten);
	return e.art === 'ok';
}

/** Ab jetzt arbeitet die App als diese Person, nie als Testperson (Entscheidung 0014). */
export function alsKontoAnmelden(k: KontoStand): void {
	const person = personVon(k);
	demo.personen = person ? [person] : [];
	demo.ichId = person?.id ?? '';
	demo.kontoId = null;
	demo.hauptrolle = demo.rolle = rolleVon(k);
	sitzung.angemeldet = true;
}
