/*
 * Aktionen anlegen, ändern und löschen (Leitung mit Recht „Planen“). Zu jeder
 * Aktion gehört ein Kalendertermin; er entsteht, ändert sich und verschwindet
 * mit ihr. Jede Funktion prüft das Recht selbst.
 */
import { aktionAusEingabe, pruefeAktion, type AktionEingabe } from '../aktionEingabe';
import { hatFehler, type Fehler } from '../eingaben';
import { mehrzahl } from '../format';
import { tagSchluessel } from '../kalender';
import { neueKennung } from '../kennung';
import { serverAktionen } from '../echt/aktionen.svelte';
import { postBekannt } from '../echt/post.svelte';
import { geraet } from '../testraum/art';
import { angemeldetZahl } from './aktionAnmeldungen.svelte';
import type { AktionDetail } from './aktionen';
import { aktionVon } from './aktionenJetzt.svelte';
import { alleBriefe } from './elternbriefeAktionen.svelte';
import { leereOrga } from './lagerorga';
import { STANDARD_ABLAUF } from './lagerplan';
import { darfLagerPlanen as darfAktionenPflegen } from './lagerplanAktionen.svelte';
import { essenAnpassen, tageAnpassen } from './lagerTage';
import { lokalIso } from './minis';
import type { KalenderTermin } from './termine';
import { demo, demoJetzt, type Umkehr } from './zustand.svelte';

export { darfAktionenPflegen };

/** Prüft die Eingabe, auch gegen das schon geplante Lagerprogramm. */
export function aktionPruefen(e: AktionEingabe, id?: string): Fehler<AktionEingabe> {
	const f = pruefeAktion(e, tagSchluessel(demoJetzt()), id ? aktionVon(id) : undefined);
	const plan = id ? demo.lagerplaene[id] : undefined;
	if (plan && !hatFehler(f) && !tageAnpassen(plan.tage, e.vonTag, e.bisTag))
		f.bisTag =
			'Für wegfallende Tage gibt es schon Programm. Räum sie zuerst im Lagerprogramm leer.';
	return f;
}

/** Der Termin zur Aktion selbst: beginnt am selben Tag (Proben dazu haben einen anderen). */
const terminVon = (a: AktionDetail): KalenderTermin | undefined =>
	demo.termine.find((t) => t.aktionId === a.id && t.start.slice(0, 10) === a.beginn.slice(0, 10));

function terminAngleichen(a: AktionDetail, termin: KalenderTermin | undefined): void {
	const daten = { start: a.beginn, ende: a.ende, titel: a.titel, ort: a.ort };
	if (termin) {
		Object.assign(termin, daten);
		return;
	}
	const dabei = [
		...new Set(demo.termine.flatMap((t) => (t.aktionId === a.id ? (t.fuer ?? []) : [])))
	];
	demo.termine.push({
		id: neueKennung('t'),
		...daten,
		gruppe: 'aktion',
		aktionId: a.id,
		...(dabei.length ? { fuer: dabei } : {})
	});
}

/** Lagerprogramm und Organisation passend zu den Tagen der Aktion. */
function lagerAngleichen(a: AktionDetail): void {
	if (a.art !== 'lager') return;
	const alt = demo.lagerplaene[a.id]?.tage ?? [];
	const tage = tageAnpassen(alt, a.beginn.slice(0, 10), a.ende.slice(0, 10));
	if (!tage) return;
	const orga = (demo.lagerorga[a.id] ??= leereOrga(a.id));
	orga.essen = essenAnpassen(orga.essen, alt, tage);
	const plan = (demo.lagerplaene[a.id] ??= {
		aktionId: a.id,
		ablauf: structuredClone(STANDARD_ABLAUF),
		tage
	});
	plan.tage = tage;
}

/** Programm und Organisation für ein Lager, das es schon vorher gab. */
export function lagerplanungAnlegen(id: string): boolean {
	const a = aktionVon(id);
	if (!darfAktionenPflegen() || !a || (demo.lagerplaene[id] && demo.lagerorga[id])) return false;
	lagerAngleichen(a);
	return id in demo.lagerplaene;
}

/** Legt an oder ändert (mit `id`). Ergebnis: Kennung, `null` ohne Recht oder bei Fehlern. */
export function aktionSpeichern(e: AktionEingabe, id?: string): string | null {
	if (!darfAktionenPflegen() || hatFehler(aktionPruefen(e, id))) return null;
	const alt = id ? aktionVon(id) : undefined;
	if (id && !alt) return null;
	const termin = alt && terminVon(alt);
	const neu: AktionDetail = {
		id: alt?.id ?? neueKennung('aktion'),
		angemeldet: alt?.angemeldet ?? 0,
		ausgeschrieben: alt?.ausgeschrieben ?? lokalIso(demoJetzt()),
		...aktionAusEingabe(e)
	};
	if (alt) demo.aktionen = demo.aktionen.map((a) => (a.id === neu.id ? neu : a));
	else demo.aktionen.push(neu);
	terminAngleichen(neu, termin);
	lagerAngleichen(neu);
	return neu.id;
}

/** Warum man die Aktion nicht löschen kann, sonst `null`. */
export function loeschHindernis(a: AktionDetail): string | null {
	if (geraet.echt && !serverAktionen())
		return 'Die Anmeldungen sind gerade nicht erreichbar. Versuche es später noch einmal.';
	const zahl = angemeldetZahl(a);
	if (zahl > 0)
		return `Es ${zahl === 1 ? 'ist' : 'sind'} schon ${mehrzahl(zahl, 'Kind', 'Kinder')} angemeldet.`;
	if (!postBekannt())
		return 'Die Elternbriefe sind gerade nicht erreichbar. Versuche es später noch einmal.';
	if (alleBriefe().some((b) => b.bezug.art === 'aktion' && b.bezug.id === a.id))
		return 'Es gibt einen Elternbrief dazu.';
	return null;
}

/** Löscht die Aktion mit Terminen und Lagerplanung. Das Ergebnis macht es rückgängig. */
export function aktionLoeschen(id: string): Umkehr | null {
	const aktion = aktionVon(id);
	if (!darfAktionenPflegen() || !aktion || loeschHindernis(aktion)) return null;
	const vorher = $state.snapshot({
		aktion,
		termine: demo.termine.filter((t) => t.aktionId === id),
		plan: demo.lagerplaene[id],
		orga: demo.lagerorga[id]
	}) as {
		aktion: AktionDetail;
		termine: KalenderTermin[];
		plan?: (typeof demo.lagerplaene)[string];
		orga?: (typeof demo.lagerorga)[string];
	};
	demo.aktionen = demo.aktionen.filter((a) => a.id !== id);
	demo.termine = demo.termine.filter((t) => t.aktionId !== id);
	delete demo.lagerplaene[id];
	delete demo.lagerorga[id];
	return () => {
		demo.aktionen.push(vorher.aktion);
		demo.termine.push(...vorher.termine);
		if (vorher.plan) demo.lagerplaene[id] = vorher.plan;
		if (vorher.orga) demo.lagerorga[id] = vorher.orga;
	};
}
