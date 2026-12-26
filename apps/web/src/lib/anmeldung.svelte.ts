/*
 * Eigene Kinder an- und abmelden: die eine Stelle, die zwischen Testversion
 * und echtem Konto unterscheidet (Entscheidung 0016).
 */
import { aktionAbmelden, aktionAnmelden, angemeldetIn } from './demo/aktionAnmeldungen.svelte';
import { kinderDesKontos } from './demo/familie.svelte';
import { demo } from './demo/zustand.svelte';
import { serverAbmelden, serverAktionen, serverAnmelden } from './echt/aktionen.svelte';
import { geraet } from './testraum/art';

export type AnmeldeKind = {
	id: string;
	vorname: string;
	/** Man meldet sich selbst an, nicht das eigene Kind. */
	selbst: boolean;
	stand: 'nicht' | 'dabei' | 'wartet';
};

/** Die eigenen Kinder und ihr Stand bei dieser Aktion. Liest den Zustand, darum in `$derived`. */
export function meineAnmeldungen(aktionId: string): AnmeldeKind[] {
	if (geraet.echt) {
		const s = serverAktionen();
		return (s?.kinder ?? []).map((k) => {
			const a = s!.meine.find((m) => m.aktion === aktionId && m.kind === k.id);
			return { ...k, stand: !a ? 'nicht' : a.wartet ? 'wartet' : 'dabei' };
		});
	}
	const kinder = kinderDesKontos();
	const dabei = angemeldetIn(
		aktionId,
		kinder.map((k) => k.id)
	);
	return kinder.map(({ id, vorname }) => ({
		id,
		vorname,
		selbst: demo.rolle === 'jugend',
		stand: dabei.includes(id) ? 'dabei' : 'nicht'
	}));
}

const NICHT = 'Das geht gerade nicht. Lade die Seite neu und versuche es noch einmal.';
const inDerDemo = (ok: boolean) => Promise.resolve(ok ? undefined : NICHT);

/** Ergebnis: Fehlertext, oder nichts, wenn es geklappt hat. */
export const kindAnmelden = (aktionId: string, kindId: string): Promise<string | undefined> =>
	geraet.echt ? serverAnmelden(aktionId, kindId) : inDerDemo(aktionAnmelden(aktionId, kindId));
export const kindAbmelden = (aktionId: string, kindId: string): Promise<string | undefined> =>
	geraet.echt ? serverAbmelden(aktionId, kindId) : inDerDemo(aktionAbmelden(aktionId, kindId));

/** „Lena angemeldet, Ben auf der Warteliste“, leer ohne Anmeldung. */
export function anmeldeText(kinder: readonly AnmeldeKind[]): string {
	const satz = (stand: AnmeldeKind['stand'], was: string) => {
		const wer = kinder.filter((k) => k.stand === stand);
		if (!wer.length) return [];
		if (wer.length === 1 && wer[0].selbst)
			return [stand === 'dabei' ? `Du bist ${was}` : `Du stehst ${was}`];
		return [`${wer.map((k) => k.vorname).join(', ')} ${was}`];
	};
	return [...satz('dabei', 'angemeldet'), ...satz('wartet', 'auf der Warteliste')].join(', ');
}
