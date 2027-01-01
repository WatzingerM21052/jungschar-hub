/** Kind-Protokoll für die Familie freigeben und ansehen (Entscheidung 0027). */
import { ruf } from './konto';
import type { Marke, ServerEintrag } from './protokoll';

export type FreigabeKonto = {
	id: string;
	name: string;
	/** `null`: nicht freigegeben. */
	seit: number | null;
};
const rufe = <T>(pfad: string, d: unknown) => ruf<T>(pfad, d, 'protokoll');

export const freigabeHolen = (kind: string) =>
	rufe<{ konten: FreigabeKonto[] }>('/freigabe/stand', { kind });
/** Ersetzt die Freigabe. Eine leere Liste nimmt sie zurück. */
export const freigabeSetzen = (kind: string, konten: string[]) =>
	rufe<{ ok: true }>('/freigabe', { kind, konten });
/** Hält nur fest, dass jemand das PDF erstellt hat. */
export const pdfMelden = (kind: string) => rufe<{ ok: true }>('/pdf', { kind });
export const familienProtokollHolen = (kind: string, nach?: Marke) =>
	rufe<{ name: string; eintraege: ServerEintrag[]; weiter: Marke | null }>('/familie', {
		kind,
		nach
	});
