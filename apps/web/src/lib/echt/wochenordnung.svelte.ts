import { alleGottesdienste, darfPlanFuehren } from '../demo/minisAktionen.svelte';
import { gottesdienstAnlegen, terminAendern } from '../demo/zustand.svelte';
import { neueKennung } from '../kennung';
import type { Abgleich, Wochenordnung } from '../minis/wochenordnung';
import { wochenordnungLesen } from '../minis/wochenordnung';
import { pdfErsteSeite } from '../rezepte/pdfLesen';
import { geraet } from '../testraum/art';
import { fehlerText } from '../testraum/konto';
import { kontoStand } from '../testraum/kontoStand.svelte';
import { blaetterHolen, blattHolen, gottesdiensteSenden } from '../testraum/wochenordnung';
import { demo } from '../demo/zustand.svelte';
import { imLeitungsraum } from './identitaet';
import { minisLaden } from './minis.svelte';

const ORT = 'Pfarrkirche';
const GESEHEN = 'jungschar-hub:wochenordnung';
const stand = $state<{ neuestes: string | null; gesehen: string | null }>({
	neuestes: null,
	gesehen: null
});

/** Gibt es ein Blatt, das auf diesem Gerät noch niemand angesehen hat? */
export const neueWochenordnung = (): boolean =>
	stand.neuestes !== null && stand.neuestes !== stand.gesehen;

export async function nachWochenordnungSehen(): Promise<void> {
	if (!geraet.echt || !darfPlanFuehren()) return;
	try {
		stand.gesehen = localStorage.getItem(GESEHEN);
	} catch {
		// Ohne Speicher kommt der Hinweis eben wieder.
	}
	stand.neuestes = (await blaetterHolen())?.[0] ?? null;
}
export function wochenordnungGesehen(): void {
	if (!stand.neuestes) return;
	stand.gesehen = stand.neuestes;
	try {
		localStorage.setItem(GESEHEN, stand.neuestes);
	} catch {
		// siehe oben
	}
}

/** Ein PDF lesen. `null`: Aufbau nicht erkannt oder kein PDF. */
export async function blattLesen(daten: ArrayBuffer): Promise<Wochenordnung | null> {
	try {
		return wochenordnungLesen(await pdfErsteSeite(daten));
	} catch {
		return null;
	}
}

/** Holt die neuesten Blätter. Ein unlesbares zählt nicht, `null` wenn keines übrig bleibt. */
export async function blaetterLaden(): Promise<Wochenordnung[] | null> {
	const gelesen: Wochenordnung[] = [];
	for (const pfad of (geraet.echt && (await blaetterHolen())) || []) {
		const daten = await blattHolen(pfad);
		const blatt = daten && (await blattLesen(daten));
		if (blatt) gelesen.push(blatt);
	}
	return gelesen.length ? gelesen : null;
}

/** Gibt einen Fehlertext zurück, oder nichts, wenn alles eingetragen ist. */
export async function gottesdiensteUebernehmen(
	zeilen: readonly Abgleich[],
	heute: string
): Promise<string | undefined> {
	if (!darfPlanFuehren()) return 'Das darf nur, wer den Minis-Plan führt.';
	if (geraet.echt && kontoStand.wert && !imLeitungsraum(kontoStand.wert)) {
		const e = await gottesdiensteSenden(
			zeilen.map((z) => ({
				...{ id: z.bisher?.id ?? neueKennung('g'), start: z.start, ende: z.ende ?? null },
				...{ titel: z.bisher?.titel ?? z.titel, ort: ORT }
			}))
		);
		await minisLaden();
		return e.art === 'ok' ? undefined : fehlerText(e);
	}
	for (const z of zeilen) {
		const [datum, beginn] = z.start.split('T');
		const ende = z.ende?.slice(11) ?? '';
		const alt = z.bisher && demo.termine.find((t) => t.id === z.bisher!.id);
		const ok = alt
			? terminAendern(
					alt.id,
					{
						...{ titel: alt.titel, ort: alt.ort, hinweis: alt.hinweis ?? '' },
						datum,
						beginn,
						ende
					},
					heute
				)
			: gottesdienstAnlegen({ titel: z.titel, ort: ORT, hinweis: '', datum, beginn, ende });
		if (!ok) return `„${z.titel}“ ließ sich nicht eintragen.`;
	}
}

export const gottesdiensteImKalender = () =>
	alleGottesdienste().map(({ id, start, titel }) => ({ id, start, titel }));
