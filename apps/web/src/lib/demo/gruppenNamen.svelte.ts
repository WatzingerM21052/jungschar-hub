import { sondergruppen, type Gruppe, type Sondergruppe } from './termine';
import { demo } from './zustand.svelte';

/** „Füchse“, „Minis“, … Unbekannte IDs geben die ID zurück. */
export function gruppenName(id: Gruppe): string {
	if (Object.hasOwn(sondergruppen, id)) return sondergruppen[id as Sondergruppe].name;
	return demo.gruppen.find((g) => g.id === id)?.name ?? id;
}

/** Marke an Terminen: „Gruppe Füchse“, aber „Minis“, „Pfarre“, „Aktion“. */
export function gruppenMarke(id: Gruppe): string {
	if (Object.hasOwn(sondergruppen, id)) return sondergruppen[id as Sondergruppe].marke;
	return `Gruppe ${gruppenName(id)}`;
}
