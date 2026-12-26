import { sondergruppen, type Gruppe, type Sondergruppe } from './termine';
import { demo } from './zustand.svelte';

/** Namen von Gruppen, die man nur aus der Post kennt: Familien laden keine Gruppenliste. */
const ausPost = $state<Record<string, string>>({});
export function gruppenNamenMerken(ids: readonly string[], namen: readonly string[]): void {
	ids.forEach((id, i) => {
		if (namen[i]) ausPost[id] = namen[i];
	});
}

/** „Füchse“, „Minis“, … Unbekannte IDs geben die ID zurück. */
export function gruppenName(id: Gruppe): string {
	if (Object.hasOwn(sondergruppen, id)) return sondergruppen[id as Sondergruppe].name;
	const name = demo.gruppen.find((g) => g.id === id)?.name;
	return name ?? (Object.hasOwn(ausPost, id) ? ausPost[id] : id);
}

/** Marke an Terminen: „Gruppe Füchse“, aber „Minis“, „Pfarre“, „Aktion“. */
export function gruppenMarke(id: Gruppe): string {
	if (Object.hasOwn(sondergruppen, id)) return sondergruppen[id as Sondergruppe].marke;
	return `Gruppe ${gruppenName(id)}`;
}
