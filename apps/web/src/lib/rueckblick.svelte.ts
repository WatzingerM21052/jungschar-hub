/*
 * „Euer Jahr“ (Entscheidung 0053): Was die eigenen Kinder in einem Kalenderjahr
 * erlebt haben, nur aus dem, was es ohnehin gibt.
 */
import { angemeldetIn } from './demo/aktionAnmeldungen.svelte';
import { alleAktionen } from './demo/aktionenJetzt.svelte';
import { diensteImJahr } from './demo/minisAnwesenheit.svelte';
import { demo, demoJetzt } from './demo/zustand.svelte';
import { aktionenLaden, serverAktionen } from './echt/aktionen.svelte';
import { tagSchluessel } from './kalender';
import type { PassAbzeichen } from './pass/blaetter';
import { passKinder, passLaden, type PassKind } from './pass/quelle.svelte';
import { geraet } from './testraum/art';
import { rueckblickHolen, type StundenJeJahr } from './testraum/gruppe';

export type JahresBlick = Pick<PassKind, 'id' | 'vorname' | 'farbe'> & {
	abzeichen: PassAbzeichen[];
	aktionen: string[];
	stunden: number;
	dienste: number;
};

/** Ab Mitte Dezember das laufende Jahr, davor das letzte. */
export const blickJahr = (heute: string): string =>
	heute.slice(5) >= '12-15' ? heute.slice(0, 4) : String(Number(heute.slice(0, 4)) - 1);
/** Dann weist auch die Startseite darauf hin. */
export const blickZeit = (heute: string): boolean => {
	const tag = heute.slice(5);
	return tag >= '12-15' || tag <= '01-31';
};

let stunden = $state.raw<StundenJeJahr[]>([]);
/** Ohne `mitPass` lädt ihn die Seite selbst. */
export async function rueckblickLaden(mitPass: boolean): Promise<void> {
	if (!geraet.echt) return;
	const [e] = await Promise.all([rueckblickHolen(), mitPass && passLaden(), aktionenLaden()]);
	if (e) stunden = e.stunden;
}

function stundenVon(kind: string, jahr: string, heute: string): number {
	if (geraet.echt) return stunden.find((s) => s.kind === kind && s.jahr === jahr)?.zahl ?? 0;
	return demo.termine.filter(
		(t) =>
			t.start.startsWith(jahr) &&
			t.start.slice(0, 10) <= heute &&
			demo.anwesenheit[t.id]?.includes(kind)
	).length;
}
const warDabei = (aktion: string, kind: string): boolean =>
	geraet.echt
		? !!serverAktionen()?.meine.some((m) => m.aktion === aktion && m.kind === kind && !m.wartet)
		: angemeldetIn(aktion, [kind]).length > 0;

/** Kinder ohne einen einzigen Eintrag fehlen. Liest den Zustand, darum in `$derived`. */
export function jahresBlicke(): { jahr: string; kinder: JahresBlick[] } {
	const heute = tagSchluessel(demoJetzt());
	// Die Testdaten liegen alle in einem Jahr.
	const jahr = geraet.echt ? blickJahr(heute) : heute.slice(0, 4);
	const kinder = passKinder(heute)
		.map((k) => ({
			id: k.id,
			vorname: k.vorname,
			farbe: k.farbe,
			abzeichen: k.abzeichen.filter((a) => a.datum.startsWith(jahr)),
			aktionen: alleAktionen()
				.filter((a) => a.beginn.startsWith(jahr) && a.beginn < heute && warDabei(a.id, k.id))
				.map((a) => a.titel),
			stunden: stundenVon(k.id, jahr, heute),
			dienste: diensteImJahr(k.id, jahr)
		}))
		.filter((k) => k.abzeichen.length || k.aktionen.length || k.stunden || k.dienste);
	return { jahr, kinder };
}
