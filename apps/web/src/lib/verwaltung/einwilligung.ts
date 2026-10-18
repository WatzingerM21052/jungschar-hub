/**
 * Reine Regeln zur Einwilligung der Eltern und Jugendlichen (Spez. §4.5). Der
 * Stichtag kommt immer von außen, damit alles ohne Uhrzeit testbar ist.
 */
import { tagPlus } from '../leitung';
import type { KalenderTermin } from '../demo/termine';
import { istJahreswechselZeit } from './gruppen';
import type { Einwilligung, Kind, Vorschlag } from './modell';
import { alterAm } from './stammblatt';

/**
 * Gilt die Einwilligung in Gesundheitsdaten (Notfallkarte) am Stichtag?
 * Eingewilligt und nicht widerrufen: ja. Widerrufen, aber der Widerruf ist
 * noch nicht wirksam (`stichtag < wirksamAb`): noch ja. Sonst nein.
 */
export function gesundheitGueltig(e: Einwilligung, stichtag: string): boolean {
	const g = e.gesundheit;
	if (!g) return false;
	if (!g.widerrufenAm) return true;
	return g.wirksamAb !== undefined && stichtag < g.wirksamAb;
}

/**
 * Läuft ein Widerruf der Gesundheitsdaten noch (noch nicht wirksam)? Dann das
 * Datum, ab dem er wirksam wird, sonst `undefined` (kein Widerruf, oder schon
 * wirksam).
 */
export function widerrufLaeuftBis(e: Einwilligung, stichtag: string): string | undefined {
	const g = e.gesundheit;
	if (!g?.widerrufenAm || g.wirksamAb === undefined) return undefined;
	return stichtag < g.wirksamAb ? g.wirksamAb : undefined;
}

/**
 * Ab wann wirkt ein Widerruf der Gesundheitsdaten (Spez. §4.5): am Folgetag
 * des spätesten Tages (`ende`, sonst `start`), an dem eine Aktion mit `fuer`
 * das Kind enthält und die am oder nach dem Stichtag endet. Gibt es keine
 * solche Aktion, wirkt der Widerruf sofort (Stichtag selbst).
 */
export function widerrufWirksamAb(
	kindId: string,
	termine: KalenderTermin[],
	stichtag: string
): { datum: string; titel?: string } {
	let spaetesterTag: string | undefined;
	let titel: string | undefined;
	for (const t of termine) {
		if (!t.fuer?.includes(kindId)) continue;
		const tag = (t.ende ?? t.start).slice(0, 10);
		if (tag < stichtag) continue;
		if (!spaetesterTag || tag > spaetesterTag) {
			spaetesterTag = tag;
			titel = t.titel;
		}
	}
	if (!spaetesterTag) return { datum: stichtag };
	return { datum: tagPlus(spaetesterTag, 1), titel };
}

/**
 * Dürfen Fotos von diesem Kind gemacht/gezeigt werden (Spez. §4.5, global
 * constraints: KJS Linz)? Unter 14 oder ohne eigenes Konto: Einwilligung der
 * Eltern und `erlaubnisse.fotos !== false`. 14–17 mit eigenem Konto:
 * zusätzlich die eigene Zustimmung (`fotosSelbst`). Ab 18 mit eigenem Konto:
 * nur die eigene Zustimmung.
 */
export function fotosErlaubt(kind: Kind, stichtag: string): boolean {
	const alter = kind.geburtsdatum ? alterAm(kind.geburtsdatum, stichtag) : undefined;
	const elternJa = kind.einwilligung.fotos !== undefined && !kind.einwilligung.fotos.widerrufenAm;
	const erlaubnisJa = kind.erlaubnisse.fotos !== false;
	const selbstJa =
		kind.einwilligung.fotosSelbst !== undefined && !kind.einwilligung.fotosSelbst.widerrufenAm;

	const unter14OderOhneKonto = !kind.selbst || (alter !== undefined && alter < 14);
	if (unter14OderOhneKonto) return elternJa && erlaubnisJa;

	const volljaehrig = alter !== undefined && alter >= 18;
	if (volljaehrig) return selbstJa;

	// 14–17 mit eigenem Konto.
	return elternJa && erlaubnisJa && selbstJa;
}

/** „Daten noch aktuell?“ (Spez.): nur im September/Oktober, wenn seit 1. September nicht bestätigt. */
export function datenAktuellFaellig(kind: Kind, stichtag: string): boolean {
	if (!istJahreswechselZeit(stichtag)) return false;
	const jahr = stichtag.slice(0, 4);
	return !kind.bestaetigtAm || kind.bestaetigtAm < `${jahr}-09-01`;
}

/** Sehen die Eltern alles (Stammblatt, Notfallkarte) oder nur Zustimmungsanfragen? */
export function elternSehenAlles(kind: Kind): boolean {
	return !kind.selbst || kind.sichtbarFuerEltern !== 'zustimmungen';
}

/**
 * Hat das Kind ein eigenes Konto und ist es am Stichtag volljährig? Dann
 * entscheidet es ab sofort überall selbst, auch wenn noch Elternkonten
 * verbunden sind (Produktentscheidung Paket 4, Task 2 Fix-Runde 1, Punkt b).
 * Ohne Geburtsdatum: nein (kann nicht geprüft werden).
 */
export function mitgliedEntscheidetSelbst(kind: Kind, stichtag: string): boolean {
	return kind.selbst !== undefined && kind.geburtsdatum !== undefined
		? alterAm(kind.geburtsdatum, stichtag) >= 18
		: false;
}

/**
 * Was ein Konto bei einem (eigenen!) Kind sehen/bearbeiten darf (Paket 4,
 * Task 3 soll diese Selektoren für die Oberfläche nutzen):
 * - `daten`: Stammdaten (Rufname/Geburtsdatum/T-Shirt), Abholung, Notfallkarte.
 * - `erlaubnisse`: die von der GL vorgeschlagenen Felder (Allein heim, Rad, …).
 * - `einwilligungen`: die drei Eltern-Einwilligungen (Datenschutz, Gesundheit,
 *   Fotos) einwilligen/widerrufen. `fotosSelbst` ist davon unabhängig immer
 *   Sache des Kindes selbst (eigenes Veto), siehe Aufrufer.
 */
export type MeinKindRechte = {
	daten: boolean;
	erlaubnisse: boolean;
	einwilligungen: boolean;
};

/**
 * Rechte der Eltern (Spez. §4.3): Ist das Kind volljährig mit eigenem Konto,
 * entscheidet nur noch das Kind selbst — die Eltern dürfen dann gar nichts
 * mehr (auch keine Erlaubnisse/Einwilligungen). Sonst dürfen die Eltern
 * Erlaubnisse und Einwilligungen immer ändern, auch wenn das Kind
 * `sichtbarFuerEltern === 'zustimmungen'` eingestellt hat — nur Stammdaten,
 * Abholung und Notfallkarte sehen/bearbeiten sie dann nicht mehr
 * (`elternSehenAlles`).
 */
export function elternDuerfen(kind: Kind, stichtag: string): MeinKindRechte {
	if (mitgliedEntscheidetSelbst(kind, stichtag))
		return { daten: false, erlaubnisse: false, einwilligungen: false };
	return { daten: elternSehenAlles(kind), erlaubnisse: true, einwilligungen: true };
}

/**
 * Rechte des Kindes selbst (nur mit eigenem Konto, sonst alles `false`):
 * Stammdaten/Abholung/Notfallkarte darf es immer bearbeiten. Erlaubnisse
 * (Sache der Eltern) und die drei Eltern-Einwilligungen darf es erst ab der
 * Volljährigkeit selbst ändern; bis dahin bleibt nur `fotosSelbst` sein
 * eigenes Veto (siehe Aufrufer, nicht Teil dieser Rechte).
 */
export function selbstDarf(kind: Kind, stichtag: string): MeinKindRechte {
	if (!kind.selbst) return { daten: false, erlaubnisse: false, einwilligungen: false };
	if (mitgliedEntscheidetSelbst(kind, stichtag))
		return { daten: true, erlaubnisse: true, einwilligungen: true };
	return { daten: true, erlaubnisse: false, einwilligungen: false };
}

/**
 * Welche Vorschläge der GL ein Konto sehen und beantworten darf (Paket 4,
 * Task 3): Allergien gehören zur Notfallkarte (`daten`, und nur mit gültiger
 * Einwilligung in Gesundheitsdaten), Erlaubnisse zu `erlaubnisse`. So sehen
 * Eltern bei „nur Zustimmungen“ keine Gesundheitsdaten, und Jugendliche
 * bestätigen keine Erlaubnisse, die Sache der Eltern sind.
 */
export function sichtbareVorschlaege(
	kind: Kind,
	rechte: MeinKindRechte,
	stichtag: string
): Vorschlag[] {
	const gesundheit = rechte.daten && gesundheitGueltig(kind.einwilligung, stichtag);
	return kind.vorschlaege.filter((v) =>
		v.aenderung.bereich === 'allergie' ? gesundheit : rechte.erlaubnisse
	);
}
