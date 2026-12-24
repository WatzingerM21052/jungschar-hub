/**
 * Zustand der PC-Seitenleiste (Rework P3, Spez. §3.1): drei Modi, am
 * Gerät gemerkt (`localStorage`, nie im Konto), und die aufgeklappten Kategorien.
 * Ohne eigene Wahl folgt der Modus der Breite: ab 1200 px offen, darunter die
 * Icon-Leiste. Ohne Speicher gelten die Standardwerte, und nichts bricht.
 */
import { SvelteSet } from 'svelte/reactivity';

export type LeistenModus = 'offen' | 'kompakt' | 'aus';
type Sichtbar = Exclude<LeistenModus, 'aus'>;

export const SPEICHER_SCHLUESSEL = 'jh.leiste';

const zustand = $state<{
	modus: LeistenModus;
	/** Zuletzt sichtbarer Modus, in dem die Leiste nach „aus“ zurückkommt. */
	zuletzt: Sichtbar;
	/** Hat der Nutzer selbst einen Modus gewählt? Sonst folgt er der Breite. */
	gewaehlt: boolean;
}>({ modus: 'offen', zuletzt: 'offen', gewaehlt: false });
/**
 * Aufgeklappte Kategorien (User 24.12.): Von selbst ist nur die offen, in der
 * man gerade ist. Von Hand geöffnete schließen sich beim Wechsel in eine andere.
 */
const offen = new SvelteSet<string>();
let betreten: string | null = null;

export const leiste = {
	get modus(): LeistenModus {
		return zustand.modus;
	},
	get offen(): ReadonlySet<string> {
		return offen;
	}
};

type Gespeichert = { modus?: unknown; zuletzt?: unknown };

function lesen(): Gespeichert {
	try {
		const wert: unknown = JSON.parse(localStorage.getItem(SPEICHER_SCHLUESSEL) ?? '{}');
		return wert && typeof wert === 'object' ? (wert as Gespeichert) : {};
	} catch {
		return {};
	}
}

function schreiben(): void {
	try {
		localStorage.setItem(
			SPEICHER_SCHLUESSEL,
			JSON.stringify({ modus: zustand.modus, zuletzt: zustand.zuletzt })
		);
	} catch {
		// Ohne Speicher gilt die Wahl nur bis zum Neuladen.
	}
}

const istModus = (m: unknown): m is LeistenModus => m === 'offen' || m === 'kompakt' || m === 'aus';
const istSichtbar = (m: unknown): m is Sichtbar => m === 'offen' || m === 'kompakt';

/** Einmal im Browser laden (AppRahmen); `breitPc` = Fenster mindestens 1200 px breit. */
export function leisteLaden(breitPc: boolean): void {
	const s = lesen();
	const standard: Sichtbar = breitPc ? 'offen' : 'kompakt';
	zustand.gewaehlt = istModus(s.modus);
	zustand.modus = istModus(s.modus) ? s.modus : standard;
	zustand.zuletzt = istSichtbar(s.zuletzt) ? s.zuletzt : istSichtbar(s.modus) ? s.modus : standard;
}

/**
 * Das Fenster wurde breiter oder schmaler (über 1200 px hinweg). Liest den
 * Speicher nicht neu: Ohne eigene Wahl folgt nur der Modus der Breite,
 * eine Wahl dieser Sitzung bleibt, auch wenn der Speicher gesperrt ist (Fix-Runde 1, M1).
 */
export function breiteGeaendert(breitPc: boolean): void {
	if (zustand.gewaehlt) return;
	const standard: Sichtbar = breitPc ? 'offen' : 'kompakt';
	zustand.modus = standard;
	zustand.zuletzt = standard;
}

/** Offen oder Icon-Leiste wählen (Knopf unten in der Leiste). */
export function modusSetzen(m: Sichtbar): void {
	zustand.modus = m;
	zustand.zuletzt = m;
	zustand.gewaehlt = true;
	schreiben();
}

/** Knopf „Navigation“ in der Kopfleiste: aus bzw. zurück im zuletzt sichtbaren Modus. */
export function leisteUmschalten(): void {
	if (zustand.modus === 'aus') zustand.modus = zustand.zuletzt;
	else {
		zustand.zuletzt = zustand.modus;
		zustand.modus = 'aus';
	}
	zustand.gewaehlt = true;
	schreiben();
}

/** Kategorie von Hand auf- bzw. zuklappen. */
export function kategorieUmschalten(id: string): void {
	if (offen.has(id)) offen.delete(id);
	else offen.add(id);
}

export function kategorieOffen(id: string): boolean {
	return offen.has(id);
}

/**
 * Nach jedem Seitenwechsel: Kommt man in eine andere Kategorie, ist danach nur
 * sie offen (`null`: Seite ohne Kategorie, alles zu). Innerhalb derselben
 * Kategorie bleibt, was von Hand auf- oder zugeklappt wurde.
 */
export function kategorieBetreten(id: string | null): void {
	if (id === betreten) return;
	betreten = id;
	offen.clear();
	if (id) offen.add(id);
}

/** Nur für Tests: zurück auf die Standardwerte, ohne den Speicher anzufassen. */
export function leisteZuruecksetzen(): void {
	zustand.modus = 'offen';
	zustand.zuletzt = 'offen';
	offen.clear();
	betreten = null;
	zustand.gewaehlt = false;
}
