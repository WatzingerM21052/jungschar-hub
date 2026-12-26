import { listenHolen } from '../testraum/gruppe';

/*
 * Für welche Gruppenstunden gibt es schon eine Anwesenheitsliste, und wie viele
 * waren da? Nur Zahlen, damit Leitungsraum und Aufgaben stimmen, ohne dass
 * Kinder im Demo-Speicher landen (Entscheidung 0018).
 */
const stand = $state<{ da: Record<string, number> | null }>({ da: null });

export async function listenLaden(): Promise<void> {
	const e = await listenHolen();
	if (e) stand.da = Object.fromEntries(e.listen.map((l) => [l.termin, l.da]));
}
/** `null`: noch nicht geladen oder nicht erreichbar. Dann ist nichts „offen“. */
export const serverListen = (): Readonly<Record<string, number>> | null => stand.da;

/** Nach einer Änderung in der Gruppe. `null`: Die Stunde ist wieder offen. */
export function listeMerken(termin: string, da: number | null): void {
	if (!stand.da) return;
	if (da === null) delete stand.da[termin];
	else stand.da[termin] = da;
}
/** Nur für Tests. */
export function serverListenSetzen(da: Record<string, number> | null): void {
	stand.da = da;
}
