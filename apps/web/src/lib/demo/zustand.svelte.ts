/**
 * Gemeinsamer Zustand der Testversion. Lebt nur im Browser-Tab und wird beim
 * Neuladen zurückgesetzt. Im Echtbetrieb kommt das aus dem Backend.
 */
import { dienstplan as startplan, tauschboerse as starttausch, type Dienstrolle } from './minis';
import { termine as starttermine, type KalenderTermin } from './termine';

export type Tausch = {
	id: string;
	gottesdienstId: string;
	rolle: Dienstrolle;
	von: string;
	grund?: string;
	/** Wer übernehmen möchte (wartet auf Bestätigung der Mini-Verantwortlichen). */
	uebernimmt?: string;
	bestaetigt?: boolean;
};

export const demo = $state({
	/** Dienste, die Familien mit „Bin da“ bestätigt haben (Schlüssel: gottesdienstId:rolle:mini). */
	zugesagt: [] as string[],
	dienstplan: structuredClone(startplan),
	tausch: structuredClone(starttausch) as Tausch[],
	termine: [...starttermine] as KalenderTermin[],
	fundGemeldet: [] as string[]
});

export const dienstSchluessel = (gottesdienstId: string, rolle: string, mini: string) =>
	`${gottesdienstId}:${rolle}:${mini}`;

/** Eigene Tauschanfrage stellen. */
export function tauschAnfragen(gottesdienstId: string, rolle: Dienstrolle, von: string): void {
	if (
		demo.tausch.some(
			(t) => t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von
		)
	)
		return;
	demo.tausch.push({ id: `tb-${Date.now()}`, gottesdienstId, rolle, von });
}

export function tauschZurueckziehen(gottesdienstId: string, rolle: Dienstrolle, von: string): void {
	demo.tausch = demo.tausch.filter(
		(t) => !(t.gottesdienstId === gottesdienstId && t.rolle === rolle && t.von === von)
	);
}

/**
 * Mini-Verantwortliche bestätigen einen Tausch: Der Dienst geht an die Person,
 * die übernommen hat, die Anfrage wird erledigt.
 */
export function tauschBestaetigen(id: string): void {
	const t = demo.tausch.find((x) => x.id === id);
	if (!t?.uebernimmt) return;
	const gd = demo.dienstplan.find((g) => g.id === t.gottesdienstId);
	const dienst = gd?.dienste.find((d) => d.rolle === t.rolle && d.mini === t.von);
	if (dienst) dienst.mini = t.uebernimmt;
	demo.tausch = demo.tausch.filter((x) => x.id !== id);
}
