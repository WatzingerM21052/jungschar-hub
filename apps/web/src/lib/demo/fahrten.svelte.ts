/*
 * Fahrgemeinschaften (Entscheidung 0050): die eine Stelle, die zwischen
 * Testversion und echtem Konto unterscheidet. Nur für Eltern und Mitglieder ab 18.
 */
import { meineAnmeldungen } from '../anmeldung.svelte';
import { fahrtGeprueft, type FahrtEingabe } from '../fahrten';
import { geraet } from '../testraum/art';
import {
	amServerFahrt,
	amServerFahrtLoeschen,
	fahrtenHolen,
	type FahrtenStand
} from '../testraum/fahrten';
import { fehlerText } from '../testraum/konto';
import { tagSchluessel } from '../kalender';
import { aktionVon } from './aktionenJetzt.svelte';
import { istElternKonto } from './familie.svelte';
import { ansichtVon } from './konten';
import { demo, demoJetzt } from './zustand.svelte';

const LEER: FahrtenStand = { darf: [], fahrten: [] };
const NICHT = 'Das geht gerade nicht. Lade die Seite neu und versuche es noch einmal.';

/** Stand der Testversion. Liest den Zustand, darum in `$derived`. */
export function fahrtenDemo(aktionId: string): FahrtenStand {
	const aktion = aktionVon(aktionId);
	if (!aktion || aktion.ende.slice(0, 10) < tagSchluessel(demoJetzt())) return LEER;
	if (!istElternKonto() && ansichtVon(demo.hauptrolle, demo.ichId, demo.kontoId) !== 'mitglied')
		return LEER;
	const darf = meineAnmeldungen(aktionId)
		.filter((k) => k.stand !== 'nicht')
		.map((k) => k.id);
	if (!darf.length) return LEER;
	return {
		darf,
		fahrten: demo.aktionFahrten
			.filter((f) => f.aktionId === aktionId)
			.map(({ art, plaetze, name, ort, telefon, kindId }) => ({
				art,
				plaetze,
				name,
				ort,
				telefon,
				kind: darf.includes(kindId) ? kindId : ''
			}))
			.sort((a, b) => a.art.localeCompare(b.art))
	};
}
/** Stand vom Server, `null` wenn er nicht erreichbar ist. */
export async function fahrtenLaden(aktionId: string): Promise<FahrtenStand | null> {
	const e = await fahrtenHolen(aktionId);
	return e.art === 'ok' ? e.daten : null;
}

const ohne = (aktionId: string, kind: string) =>
	demo.aktionFahrten.filter((f) => f.aktionId !== aktionId || f.kindId !== kind);

/** Ergebnis: Fehlertext, oder nichts, wenn es geklappt hat. */
export async function fahrtSpeichern(
	aktionId: string,
	kind: string,
	eingabe: FahrtEingabe
): Promise<string | undefined> {
	const fahrt = fahrtGeprueft(eingabe);
	if (!fahrt) return NICHT;
	if (geraet.echt) {
		const e = await amServerFahrt(aktionId, kind, fahrt);
		return e.art === 'ok' ? undefined : fehlerText(e);
	}
	if (!fahrtenDemo(aktionId).darf.includes(kind)) return NICHT;
	demo.aktionFahrten = [...ohne(aktionId, kind), { aktionId, kindId: kind, ...fahrt }];
}
export async function fahrtLoeschen(aktionId: string, kind: string): Promise<string | undefined> {
	if (geraet.echt) {
		const e = await amServerFahrtLoeschen(aktionId, kind);
		return e.art === 'ok' ? undefined : fehlerText(e);
	}
	if (!fahrtenDemo(aktionId).darf.includes(kind)) return NICHT;
	demo.aktionFahrten = ohne(aktionId, kind);
}
