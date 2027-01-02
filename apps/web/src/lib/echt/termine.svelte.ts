import { gruppenNamenMerken } from '../demo/gruppenNamen.svelte';
import { termineHolen, type TermineStand } from '../testraum/termine';

/*
 * Kalender echter Konten, die ihn nicht pflegen (Entscheidung 0036). Kommt nie
 * in den Demo-Speicher: Der Minis-Plan hielte die Termine sonst für eigene.
 */
const stand = $state<{ wert: TermineStand | null }>({ wert: null });

/** Nur die jüngste Anfrage zählt. */
let anfrage = 0;
export async function termineLaden(): Promise<boolean> {
	const diese = ++anfrage;
	const neu = await termineHolen();
	if (neu && diese === anfrage) serverTermineSetzen(neu);
	return neu !== null;
}
/** `null`: noch nicht geladen oder nicht erreichbar. */
export const serverTermine = (): TermineStand | null => stand.wert;

/** Beim Laden und für Tests. */
export function serverTermineSetzen(wert: TermineStand | null): void {
	stand.wert = wert;
	if (wert)
		gruppenNamenMerken(
			wert.gruppen.map((g) => g.id),
			wert.gruppen.map((g) => g.name)
		);
}
