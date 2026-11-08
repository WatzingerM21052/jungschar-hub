/**
 * Zustand der PC-Seitenleiste (Rework P3, Spez. §3.1): drei Modi und die vom
 * Nutzer zugeklappten Kategorien, am Gerät gemerkt (`localStorage`, nie im Konto).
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
/** Vom Nutzer zugeklappte Kategorie-IDs (reaktiv, wird an Ort und Stelle geändert). */
const zu = new SvelteSet<string>();

export const leiste = {
	get modus(): LeistenModus {
		return zustand.modus;
	},
	get zu(): ReadonlySet<string> {
		return zu;
	}
};

type Gespeichert = { modus?: unknown; zuletzt?: unknown; zu?: unknown };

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
			JSON.stringify({
				// Den Modus nur speichern, wenn er gewählt wurde: Sonst folgt er weiter der Breite.
				...(zustand.gewaehlt ? { modus: zustand.modus, zuletzt: zustand.zuletzt } : {}),
				zu: [...zu]
			})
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
	zu.clear();
	if (Array.isArray(s.zu)) for (const x of s.zu) if (typeof x === 'string') zu.add(x);
}

/**
 * Das Fenster wurde breiter oder schmaler (über 1200 px hinweg). Liest den
 * Speicher nicht neu: Ohne eigene Wahl folgt nur der Modus der Breite,
 * zugeklappte Kategorien und eine Wahl dieser Sitzung bleiben, auch wenn der
 * Speicher gesperrt ist (Fix-Runde 1, M1).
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

/** Kategorie auf- bzw. zuklappen, gemerkt. */
export function kategorieUmschalten(id: string): void {
	if (zu.has(id)) zu.delete(id);
	else zu.add(id);
	schreiben();
}

export function kategorieOffen(id: string): boolean {
	return !zu.has(id);
}

/**
 * Brief §5.2: Betritt man eine Kategorie, öffnet sie sich automatisch (gemerkt).
 * Danach lässt sie sich normal wieder zuklappen, kein Knopf bleibt ohne Wirkung.
 */
export function kategorieBetreten(id: string): void {
	if (!zu.has(id)) return;
	zu.delete(id);
	schreiben();
}

/** Nur für Tests: zurück auf die Standardwerte, ohne den Speicher anzufassen. */
export function leisteZuruecksetzen(): void {
	zustand.modus = 'offen';
	zustand.zuletzt = 'offen';
	zu.clear();
	zustand.gewaehlt = false;
}
