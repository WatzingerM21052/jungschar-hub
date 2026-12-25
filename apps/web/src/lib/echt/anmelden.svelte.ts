import { demo } from '../demo/zustand.svelte';
import { sitzung } from '../demo/sitzung.svelte';
import { kinderHolen, type Bestand, type Gruppe } from '../testraum/kinder';
import type { KontoStand } from '../testraum/konto';
import type { Verwaltungsgruppe } from '../verwaltung/modell';
import { personVon, rolleVon } from './identitaet';

/** Ohne Altersangabe gilt eine Gruppe für alle. */
const alsGruppe = (g: Gruppe): Verwaltungsgruppe => ({
	id: g.id,
	name: g.name,
	symbol: g.symbol || undefined,
	alterVon: g.alterVon ?? 0,
	alterBis: g.alterBis ?? 99,
	leitung: []
});

/** Nur die Anzahl: Namen und Daten der Kinder bleiben auf ihren Seiten. */
const gezaehlt = $state({ kinder: 0 });
export const kinderAmServer = (): number => gezaehlt.kinder;

/** Merkt sich Gruppen (z. B. für neue Termine) und die Zahl der aktiven Kinder. */
export function bestandMerken({ gruppen, kinder }: Bestand): void {
	demo.gruppen = gruppen.map(alsGruppe);
	gezaehlt.kinder = kinder.filter((k) => k.leitung && k.status === 'aktiv').length;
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
