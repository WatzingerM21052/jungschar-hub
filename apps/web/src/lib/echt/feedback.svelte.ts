import { rueckmeldungenHolen, type ServerRueckmeldung } from '../testraum/feedback';

/* Rückmeldungen für Admin und Verantwortliche (Entscheidung 0026). */
const stand = $state<{ da: ServerRueckmeldung[] | null }>({ da: null });

/** Nur die jüngste Anfrage zählt. */
let anfrage = 0;
export async function rueckmeldungenLaden(): Promise<boolean> {
	const diese = ++anfrage;
	const neu = await rueckmeldungenHolen();
	if (neu && diese === anfrage) stand.da = neu.rueckmeldungen;
	return neu !== null;
}
/** `null`: noch nie geladen. Das ist nicht dasselbe wie „nichts da“. */
export const rueckmeldungen = (): readonly ServerRueckmeldung[] | null => stand.da;
export const offeneRueckmeldungen = (): ServerRueckmeldung[] =>
	stand.da?.filter((r) => r.erledigt === null) ?? [];

/** Nur für Tests. */
export function rueckmeldungenSetzen(da: ServerRueckmeldung[] | null): void {
	anfrage++;
	stand.da = da;
}
