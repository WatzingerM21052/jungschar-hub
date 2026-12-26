import type { ZusageAntwort } from '../elternbriefe/elternabend';
import type { Antwort } from '../testraum/konto';
import { zusageSenden, zusagenHolen, type ServerZusage } from '../testraum/post';

/* Eigene Antworten zu Elternabenden im echten Konto (Entscheidung 0019). */
const stand = $state<{ je: Record<string, ServerZusage> | null }>({ je: null });

let anfrage = 0;
export async function zusagenLaden(): Promise<boolean> {
	const diese = ++anfrage;
	const e = await zusagenHolen();
	if (e && diese === anfrage)
		stand.je = Object.fromEntries(e.zusagen.map(({ abend, ...z }) => [abend, z]));
	return e !== null;
}
/** `null`: noch nicht geladen. Dann weiß die App nicht, ob es schon eine Antwort gibt. */
export const serverZusagen = (): Readonly<Record<string, ServerZusage>> | null => stand.je;

/** Danach steht da, was der Server gespeichert hat. */
export async function zusageAmServer(
	abend: string,
	antwort: ZusageAntwort | null
): Promise<Antwort<unknown>> {
	const e = await zusageSenden(abend, antwort);
	await zusagenLaden();
	return e;
}
/** Nur für Tests. */
export function serverZusagenSetzen(je: Record<string, ServerZusage> | null): void {
	anfrage++;
	stand.je = je;
}
