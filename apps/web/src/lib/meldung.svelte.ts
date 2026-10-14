/** Kurze Rückmeldungen („Toast“) nach erledigten Aktionen. */
export type Meldung = { id: number; text: string };

let naechsteId = 1;

export const meldungen = $state<{ liste: Meldung[] }>({ liste: [] });

export function melden(text: string, dauer = 4000): void {
	const id = naechsteId++;
	meldungen.liste = [...meldungen.liste, { id, text }];
	setTimeout(() => {
		meldungen.liste = meldungen.liste.filter((m) => m.id !== id);
	}, dauer);
}
