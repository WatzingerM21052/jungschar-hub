/*
 * Entwurf „Tageszeit überall“ (12.12.): Das Neue liegt hinter einem Schalter,
 * damit Alt und Neu auf den echten Seiten verglichen werden können
 * (`/muster/tageszeit`). Dazu eine feste Tageszeit zum Durchschauen.
 * Gespeichert nur auf diesem Gerät; nach der Sichtung wird Neu der Standard
 * und dieser Schalter verschwindet.
 */
import { TAGESZEITEN, tageszeitJetzt, type Tageszeit } from '#lib/tageszeit.ts';

export const ENTWURF_SCHLUESSEL = 'jh.entwurf';
export const ZEIT_SCHLUESSEL = 'jh.entwurf-zeit';

function lesen(schluessel: string): string | null {
	try {
		return localStorage.getItem(schluessel);
	} catch {
		return null;
	}
}
function schreiben(schluessel: string, wert: string | null): void {
	try {
		if (wert === null) localStorage.removeItem(schluessel);
		else localStorage.setItem(schluessel, wert);
	} catch {
		/* nur für die Sitzung */
	}
}

const istZeit = (w: unknown): w is Tageszeit =>
	typeof w === 'string' && (TAGESZEITEN as readonly string[]).includes(w);

let neu = $state(lesen(ENTWURF_SCHLUESSEL) === 'neu');
let fest = $state<Tageszeit | null>(
	istZeit(lesen(ZEIT_SCHLUESSEL)) ? (lesen(ZEIT_SCHLUESSEL) as Tageszeit) : null
);

/** Ist der Entwurf eingeschaltet? */
export const entwurfNeu = (): boolean => neu;
export function entwurfSetzen(an: boolean): void {
	neu = an;
	schreiben(ENTWURF_SCHLUESSEL, an ? 'neu' : null);
}

/** Feste Tageszeit zum Durchschauen (null = echte Uhr). */
export const festeZeit = (): Tageszeit | null => fest;
export function festeZeitSetzen(z: Tageszeit | null): void {
	fest = z;
	schreiben(ZEIT_SCHLUESSEL, z);
}

/** Tageszeit der Uhr, außer eine feste ist gewählt. */
export const uhrTageszeit = (jetzt?: Date): Tageszeit =>
	// Einmaliger Blick auf die Uhr, kein reaktiver Zustand.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	fest ?? tageszeitJetzt(jetzt ?? new Date());

/** `data-entwurf="neu"` am <html>, damit CSS das Neue zeigen kann. */
export function entwurfAmDokument(an: boolean, el: HTMLElement = document.documentElement): void {
	if (an) el.dataset.entwurf = 'neu';
	else delete el.dataset.entwurf;
}
