import { demoJetzt } from '#lib/demo/zustand.svelte.ts';
import { tagSchluessel } from '#lib/kalender.ts';
import {
	blattMit,
	filtern,
	istGefiltert,
	neuAb,
	OHNE_FILTER,
	passBlaetter,
	type PassAbzeichen,
	type PassBlatt,
	type PassFilter
} from '#lib/pass/blaetter.ts';

/**
 * Gemeinsames Verhalten aller Pass-Stile (Pass-Rework 12.12.): Filter wirken
 * vor der Aufteilung in Blätter, geöffnet wird das neueste Blatt, der Dialog
 * blättert durch alle Abzeichen in Reihenfolge des Passes. Jeder Stil zeichnet
 * nur noch sein eigenes Bild.
 */
export type Blattwahl = {
	readonly filter: PassFilter;
	readonly gefiltert: boolean;
	readonly blaetter: PassBlatt[];
	readonly index: number;
	readonly blatt: PassBlatt;
	readonly gewaehlt: PassAbzeichen | undefined;
	readonly vorher: (() => void) | undefined;
	readonly nachher: (() => void) | undefined;
	istNeu(a: PassAbzeichen | undefined): boolean;
	gehe(i: number): void;
	waehle(id: string | null): void;
	filterSetzen(f: PassFilter): void;
	finden(id: string): void;
};

export function blattwahl(abzeichen: () => PassAbzeichen[], proBlatt: number): Blattwahl {
	const heute = tagSchluessel(demoJetzt());
	const neuSeit = neuAb(demoJetzt());

	let filter = $state<PassFilter>(OHNE_FILTER);
	const sichtbar = $derived(filtern(abzeichen(), filter));
	const gefiltert = $derived(istGefiltert(filter) && sichtbar.length > 0);
	const blaetter = $derived(
		gefiltert
			? passBlaetter(sichtbar, proBlatt, heute, { frei: false })
			: passBlaetter(abzeichen(), proBlatt, heute)
	);
	let gewuenscht = $state<number | null>(null);
	const index = $derived(Math.min(gewuenscht ?? blaetter.length - 1, blaetter.length - 1));
	const blatt = $derived(blaetter[index]);

	let gewaehltId = $state<string | null>(null);
	const reihe = $derived(blaetter.flatMap((b) => b.abzeichen));
	const pos = $derived(reihe.findIndex((a) => a.id === gewaehltId));

	function gehe(i: number) {
		const ziel = Math.max(0, Math.min(blaetter.length - 1, i));
		if (ziel !== index) gewuenscht = ziel;
	}
	function zeige(p: number) {
		const a = reihe[p];
		if (!a) return;
		gehe(blattMit(blaetter, a.id));
		gewaehltId = a.id;
	}

	return {
		get filter() {
			return filter;
		},
		get gefiltert() {
			return gefiltert;
		},
		get blaetter() {
			return blaetter;
		},
		get index() {
			return index;
		},
		get blatt() {
			return blatt;
		},
		get gewaehlt() {
			return pos >= 0 ? reihe[pos] : undefined;
		},
		get vorher() {
			return pos > 0 ? () => zeige(pos - 1) : undefined;
		},
		get nachher() {
			return pos >= 0 && pos < reihe.length - 1 ? () => zeige(pos + 1) : undefined;
		},
		istNeu: (a) => !!a && a.datum >= neuSeit,
		gehe,
		waehle(id) {
			gewaehltId = id;
		},
		filterSetzen(f) {
			filter = f;
			gewuenscht = null;
			gewaehltId = null;
		},
		finden(id) {
			if (gefiltert && !sichtbar.some((a) => a.id === id)) filter = OHNE_FILTER;
			const i = blattMit(blaetter, id);
			if (i < 0) return;
			gehe(i);
			gewaehltId = id;
		}
	};
}
