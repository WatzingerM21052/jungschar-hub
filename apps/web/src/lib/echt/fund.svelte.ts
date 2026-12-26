import { fundeHolen, type ServerFunde } from '../testraum/fund';

/* Fundstücke des echten Kontos (Entscheidung 0023), getrennt vom Demo-Speicher. */
const stand = $state<{ da: ServerFunde | null; erreichbar: boolean }>({
	da: null,
	erreichbar: true
});

/** Nur die jüngste Anfrage zählt. */
let anfrage = 0;
export async function fundLaden(): Promise<boolean> {
	const diese = ++anfrage;
	const neu = await fundeHolen();
	if (diese !== anfrage) return neu !== null;
	stand.erreichbar = neu !== null;
	if (neu) stand.da = neu;
	return neu !== null;
}
/** `null`: noch nie geladen. Das ist nicht dasselbe wie „nichts da“. */
export const serverFunde = (): ServerFunde | null => stand.da;
/** Klappte das letzte Laden? Sonst kann die Liste veraltet sein. */
export const fundErreichbar = (): boolean => stand.erreichbar;

/** Nur für Tests. */
export function serverFundeSetzen(da: ServerFunde | null): void {
	anfrage++;
	stand.da = da;
	stand.erreichbar = true;
}
