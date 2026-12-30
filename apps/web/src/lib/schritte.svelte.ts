/*
 * Lange Formulare in Teilen (30.12., Variante A). Ein `SchrittLauf` weiß,
 * welcher Teil offen ist, was schon erledigt ist und wo etwas fehlt. Das
 * Formular nennt seine Teile und eine Prüfung über alle Felder, den Rest
 * zeigen `Bestaetigung` (Leiste, Weiter, Zurück) und `Teil`.
 *
 * Neu anlegen: der Reihe nach, zurück geht immer. „Weiter“ prüft nur den
 * offenen Teil. Bearbeiten (`frei`): alle Teile offen, Speichern geht immer.
 */
import { SvelteSet } from 'svelte/reactivity';
import type { Fehler } from './eingaben';

export type Schritt<T> = {
	id: string;
	titel: string;
	/** Felder dieses Teils, damit ein Fehler am richtigen Ort landet. */
	felder?: readonly (keyof T)[];
	/** Kurz, was hier steht, z. B. „Sa, 3. Juli 2027 · Badesee“. */
	info?: string;
	freiwillig?: boolean;
};
export type SchrittStand = 'offen' | 'erledigt' | 'fehlt' | 'aktiv' | 'gesperrt';

/** Was Dialog und Leiste davon brauchen, ohne die Felder zu kennen. */
export type SchrittAnsicht = {
	readonly teile: readonly { id: string; titel: string; info?: string; freiwillig?: boolean }[];
	readonly nr: number;
	readonly aktiv: { titel: string };
	readonly letzter: boolean;
	readonly frei: boolean;
	stand(i: number): SchrittStand;
	gehe(i: number): void;
	weiter(): boolean;
};

export class SchrittLauf<T = unknown> {
	#teile: () => Schritt<T>[];
	#pruefe: () => Fehler<T>;
	#frei: () => boolean;
	#id = $state('');
	#erreicht = new SvelteSet<string>();
	/** Teile, deren Fehler man schon sehen darf. */
	#geprueft = new SvelteSet<string>();

	constructor(o: { teile: () => Schritt<T>[]; pruefe: () => Fehler<T>; frei: () => boolean }) {
		this.#teile = o.teile;
		this.#pruefe = o.pruefe;
		this.#frei = o.frei;
	}

	get teile(): Schritt<T>[] {
		return this.#teile();
	}
	get frei(): boolean {
		return this.#frei();
	}
	get nr(): number {
		return Math.max(
			0,
			this.teile.findIndex((t) => t.id === this.#id)
		);
	}
	get aktiv(): Schritt<T> {
		return this.teile[this.nr];
	}
	get letzter(): boolean {
		return this.nr === this.teile.length - 1;
	}
	/** Fehler, die man schon sehen darf. */
	get fehler(): Fehler<T> {
		const alle = this.#pruefe();
		const sichtbar: Fehler<T> = {};
		for (const t of this.teile)
			if (this.#geprueft.has(t.id))
				for (const feld of t.felder ?? []) if (alle[feld]) sichtbar[feld] = alle[feld];
		return sichtbar;
	}

	beginne(id?: string): void {
		const teile = this.teile;
		const nr = Math.max(
			0,
			teile.findIndex((t) => t.id === id)
		);
		this.#geprueft.clear();
		this.#erreicht.clear();
		for (const t of teile.slice(0, nr + 1)) this.#erreicht.add(t.id);
		for (const t of teile.slice(0, nr)) this.#geprueft.add(t.id);
		this.#id = teile[nr].id;
	}

	#hatFehler(t: Schritt<T>, fehler = this.#pruefe()): boolean {
		return (t.felder ?? []).some((f) => fehler[f]);
	}
	erreichbar(i: number): boolean {
		return this.frei || this.teile.slice(i).some((t) => this.#erreicht.has(t.id));
	}
	stand(i: number): SchrittStand {
		const t = this.teile[i];
		if (this.#geprueft.has(t.id) && this.#hatFehler(t)) return 'fehlt';
		if (i === this.nr) return 'aktiv';
		if (this.frei || this.#geprueft.has(t.id)) return 'erledigt';
		return this.erreichbar(i) ? 'offen' : 'gesperrt';
	}

	gehe(i: number): void {
		if (i < 0 || i >= this.teile.length || !this.erreichbar(i)) return;
		if (this.frei) this.#geprueft.add(this.aktiv.id);
		this.#id = this.teile[i].id;
	}
	/** `false`: Im offenen Teil fehlt noch etwas. */
	weiter(): boolean {
		const t = this.aktiv;
		this.#geprueft.add(t.id);
		if (this.#hatFehler(t)) return false;
		const naechster = this.teile[this.nr + 1];
		if (naechster) {
			this.#erreicht.add(naechster.id);
			this.#id = naechster.id;
		}
		return true;
	}
	/** Vor dem Speichern: alles prüfen, zum ersten Teil springen, in dem etwas fehlt. */
	allesDa(): boolean {
		const fehler = this.#pruefe();
		for (const t of this.teile) this.#geprueft.add(t.id);
		const falsch = this.teile.find((t) => this.#hatFehler(t, fehler));
		if (falsch) {
			this.#id = falsch.id;
			return false;
		}
		return !Object.values(fehler).some(Boolean);
	}
}
