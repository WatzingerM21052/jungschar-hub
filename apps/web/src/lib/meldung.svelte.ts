/**
 * Kurze Rückmeldungen („Toast“) nach erledigten Aktionen. Mit `rueckgaengig`
 * bekommt die Meldung einen Knopf, der die Aktion zurücknimmt (Spez. §4).
 */
export type Meldung = {
	id: number;
	text: string;
	dauer: number;
	rueckgaengig?: () => unknown;
	pausiert: boolean;
};

export const DAUER = 4000;
export const DAUER_RUECKGAENGIG = 8000;
/** Nach dem Fortsetzen bleibt mindestens so viel Zeit zum Lesen. */
const MINDESTENS_NACH_PAUSE = 2000;

let naechsteId = 1;

export const meldungen = $state<{ liste: Meldung[] }>({ liste: [] });

/** Laufende Uhren je Meldung (bewusst nicht reaktiv, die Oberfläche liest sie nie). */
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const uhren = new Map<
	number,
	{ handle?: ReturnType<typeof setTimeout>; rest: number; start: number }
>();

const finden = (id: number) => meldungen.liste.find((m) => m.id === id);

function starten(id: number, rest: number): void {
	uhren.set(id, { rest, start: Date.now(), handle: setTimeout(() => meldungSchliessen(id), rest) });
}

export function melden(
	text: string,
	{ rueckgaengig, dauer }: { rueckgaengig?: () => unknown; dauer?: number } = {}
): number {
	const id = naechsteId++;
	const d = dauer ?? (rueckgaengig ? DAUER_RUECKGAENGIG : DAUER);
	meldungen.liste = [...meldungen.liste, { id, text, dauer: d, rueckgaengig, pausiert: false }];
	starten(id, d);
	return id;
}

export function meldungSchliessen(id: number): void {
	const uhr = uhren.get(id);
	if (uhr?.handle) clearTimeout(uhr.handle);
	uhren.delete(id);
	meldungen.liste = meldungen.liste.filter((m) => m.id !== id);
}

/**
 * Alle Meldungen schließen (Gesamt-Review K6): beim An- und Abmelden bzw.
 * „Ansicht wechseln“, damit niemand die Aktion eines anderen Kontos zurücknimmt.
 */
export function alleMeldungenSchliessen(): void {
	for (const m of meldungen.liste) meldungSchliessen(m.id);
}

export function meldungPausieren(id: number): void {
	const uhr = uhren.get(id);
	const m = finden(id);
	if (!uhr || !m || m.pausiert) return;
	clearTimeout(uhr.handle);
	uhr.handle = undefined;
	uhr.rest -= Date.now() - uhr.start;
	m.pausiert = true;
}

export function meldungFortsetzen(id: number): void {
	const uhr = uhren.get(id);
	const m = finden(id);
	if (!uhr || !m || !m.pausiert) return;
	m.pausiert = false;
	starten(id, Math.max(uhr.rest, MINDESTENS_NACH_PAUSE));
}

/** Nimmt die Aktion zurück (höchstens einmal) und bestätigt das kurz. */
export function meldungRueckgaengig(id: number): void {
	const umkehr = finden(id)?.rueckgaengig;
	if (!umkehr) return;
	meldungSchliessen(id);
	// Gibt die Umkehr einen Text zurück, ging es nicht mehr (z. B. „Geht nicht mehr: …“).
	const grund = umkehr();
	melden(typeof grund === 'string' ? grund : 'Rückgängig gemacht.');
}
