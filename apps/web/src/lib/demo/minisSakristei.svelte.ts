/**
 * Sakristei-Bestand im Demo-Zustand (Entscheidung 28.11., Issue #146): nur
 * die Leitung mit Recht am Minis-Plan sieht und pflegt ihn. Jede Änderung
 * gibt eine Umkehr zurück. Ein Mini trägt höchstens ein Gewand; wer ein
 * anderes bekommt, gibt das alte zurück (es ist dann frei).
 *
 * Wunsch 30.11.: Sakristei und Gewandgröße hängen zusammen. Bekommt ein Mini
 * ein Gewand, gilt dessen Größe als seine Gewandgröße; ändert sich die Größe
 * eines vergebenen Gewands, zieht die Größe beim Mini mit. Rückgängig nimmt
 * beides zurück.
 */
import { neueKennung } from '../kennung';
import { gewandNormal, istGewandGroesse } from '../minis/gewand';
import {
	freieGewaender,
	gewandDes,
	nummerFehler,
	type Gewand,
	type GewandZustand
} from '../minis/sakristei';
import { alleMinis, darfPlanFuehren, jetztLokal } from './minisAktionen.svelte';
import { gewandSetzen } from './minisGewand.svelte';
import { demo, type Umkehr } from './zustand.svelte';

const finden = (id: string) => demo.minisGewaender.find((g) => g.id === id);
const kopie = (g: Gewand): Gewand => ({ ...g });
/** Gewandgröße des Trägers an das Gewand angleichen; Rückgängig in umgekehrter Reihenfolge. */
function mitGroesse(umkehr: Umkehr, miniId: string | undefined, groesse: string): Umkehr {
	const groesseUmkehr = miniId ? gewandSetzen(miniId, groesse) : null;
	return () => {
		groesseUmkehr?.();
		umkehr();
	};
}
/** Felder eines Gewands aus einer Kopie zurückschreiben (fehlende entfernen). */
function zurueck(id: string, vorher: Gewand) {
	const g = finden(id);
	if (!g) return;
	for (const k of ['miniId', 'ausgemustert'] as const) if (!(k in vorher)) delete g[k];
	Object.assign(g, vorher);
}

/** Der ganze Bestand (auch ausgemusterte), nur für die Leitung. */
export function sakristeiJetzt(): Gewand[] {
	return darfPlanFuehren() ? demo.minisGewaender : [];
}

export type GewandEingabe = { nummer: number; groesse: string; zustand: GewandZustand };

const gueltig = (e: GewandEingabe, ausser?: string) =>
	istGewandGroesse(e.groesse) && nummerFehler(demo.minisGewaender, e.nummer, ausser) === null;

export function gewandAnlegen(e: GewandEingabe): { id: string; umkehr: Umkehr } | null {
	if (!darfPlanFuehren() || !gueltig(e)) return null;
	const id = neueKennung('gw');
	demo.minisGewaender.push({
		id,
		nummer: e.nummer,
		groesse: gewandNormal(e.groesse),
		zustand: e.zustand
	});
	return {
		id,
		umkehr: () => {
			demo.minisGewaender = demo.minisGewaender.filter((g) => g.id !== id);
		}
	};
}

/** Nummer, Größe, Zustand ändern. „Muss repariert werden“ gibt das Gewand nicht automatisch zurück. */
export function gewandBearbeiten(id: string, e: GewandEingabe): Umkehr | null {
	const g = finden(id);
	if (!darfPlanFuehren() || !g || !gueltig(e, id)) return null;
	const vorher = kopie(g);
	Object.assign(g, { nummer: e.nummer, groesse: gewandNormal(e.groesse), zustand: e.zustand });
	return mitGroesse(() => zurueck(id, vorher), g.miniId, g.groesse);
}

/**
 * Gewand einem Mini geben (`null` = zurück in die Sakristei). Hatte das Mini
 * schon eines, ist das alte danach frei.
 */
export function gewandZuordnen(id: string, miniId: string | null): Umkehr | null {
	const g = finden(id);
	if (!darfPlanFuehren() || !g || g.ausgemustert) return null;
	if (miniId !== null && !alleMinis().some((m) => m.id === miniId)) return null;
	if ((g.miniId ?? null) === miniId) return null;
	const vorher = kopie(g);
	const altes = miniId ? gewandDes(demo.minisGewaender, miniId) : undefined;
	const altesVorher = altes && kopie(altes);
	if (altes) delete altes.miniId;
	if (miniId) g.miniId = miniId;
	else delete g.miniId;
	return mitGroesse(
		() => {
			zurueck(id, vorher);
			if (altesVorher) zurueck(altesVorher.id, altesVorher);
		},
		miniId ?? undefined,
		g.groesse
	);
}

/** Ausmustern statt löschen (nichts verschwindet spurlos); wer es trug, hat dann keins. */
export function gewandAusmustern(id: string): Umkehr | null {
	const g = finden(id);
	if (!darfPlanFuehren() || !g || g.ausgemustert) return null;
	const vorher = kopie(g);
	delete g.miniId;
	g.ausgemustert = jetztLokal().slice(0, 10);
	return () => zurueck(id, vorher);
}

/**
 * Löschen nur für versehentlich Angelegtes (Wunsch 28.11.); alte oder kaputte
 * Gewänder werden ausgemustert. Rückgängig setzt es an dieselbe Stelle.
 */
export function gewandLoeschen(id: string): { gewand: Gewand; umkehr: Umkehr } | null {
	const i = demo.minisGewaender.findIndex((g) => g.id === id);
	if (!darfPlanFuehren() || i < 0) return null;
	const [weg] = demo.minisGewaender.splice(i, 1);
	const gewand = kopie(weg);
	return {
		gewand,
		umkehr: () => {
			if (!finden(id)) demo.minisGewaender.splice(i, 0, kopie(gewand));
		}
	};
}

export function gewandZurueckholen(id: string): Umkehr | null {
	const g = finden(id);
	if (!darfPlanFuehren() || !g?.ausgemustert) return null;
	const vorher = kopie(g);
	delete g.ausgemustert;
	return () => zurueck(id, vorher);
}

/**
 * „Gewand wird zu klein“ erledigt mit neuer Größe: Gibt es ein freies
 * Gewand dieser Größe, bekommt das Mini das erste davon, das alte ist wieder
 * frei. Ohne freies passendes: `null` (nichts geändert).
 */
export function gewandTauschen(
	miniId: string,
	groesse: string
): { neu: Gewand; alt?: Gewand; umkehr: Umkehr } | null {
	if (!darfPlanFuehren()) return null;
	const neu = freieGewaender(demo.minisGewaender, groesse)[0];
	if (!neu) return null;
	const alt = gewandDes(demo.minisGewaender, miniId);
	const umkehr = gewandZuordnen(neu.id, miniId);
	return umkehr ? { neu: kopie(neu), ...(alt ? { alt: kopie(alt) } : {}), umkehr } : null;
}

/** Gewänder, die noch bei Ehemaligen (nicht mehr aktiven Minis) sind. */
export function beiEhemaligen(): Gewand[] {
	if (!darfPlanFuehren()) return [];
	const aktiv = alleMinis().map((m) => m.id);
	return demo.minisGewaender.filter(
		(g) => !g.ausgemustert && g.miniId && !aktiv.includes(g.miniId)
	);
}
