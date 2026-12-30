import { geraet } from '../testraum/art';

/*
 * „Als Elternteil ansehen“ (Entscheidung 0031). Ob die Ansicht läuft, steht beim
 * Laden der App fest und wechselt nur mit einem Neuladen, wie Test und echt
 * (`art.ts`): Der Abgleich hielte einen ausgetauschten Zustand sonst für Löschen.
 * Gemerkt wird sie nur in diesem Tab.
 */
export type AnsichtGruppe = { id: string; name: string };
export type Elternansicht = {
	gruppe: AnsichtGruppe;
	/** Zur Wahl unter „Andere Gruppe“. */
	gruppen: AnsichtGruppe[];
	/** Dorthin führt „Beenden“. */
	zurueck: string;
};
const SCHLUESSEL = 'jungschar-hub:elternansicht';

const istGruppe = (g: unknown): g is AnsichtGruppe =>
	typeof (g as AnsichtGruppe)?.id === 'string' && typeof (g as AnsichtGruppe).name === 'string';

/** `null`: keine Ansicht oder nichts Brauchbares. Zurück geht es nur in die eigene App. */
export function ansichtAus(text: string | null): Elternansicht | null {
	try {
		const a = JSON.parse(text ?? 'null') as Elternansicht | null;
		if (!a || !istGruppe(a.gruppe) || !Array.isArray(a.gruppen)) return null;
		const zurueck = /^\/(?![/\\])/.test(a.zurueck) ? a.zurueck : '/';
		return { gruppe: a.gruppe, gruppen: a.gruppen.filter(istGruppe), zurueck };
	} catch {
		return null;
	}
}
function gemerkt(): string | null {
	try {
		return sessionStorage.getItem(SCHLUESSEL);
	} catch {
		return null;
	}
}
/** `false`: Der Browser lässt nichts merken. */
export function ansichtMerken(a: Elternansicht | null): boolean {
	try {
		if (a) sessionStorage.setItem(SCHLUESSEL, JSON.stringify(a));
		else sessionStorage.removeItem(SCHLUESSEL);
		return true;
	} catch {
		return false;
	}
}

/** Hier geht es um das echte Konto. Mit der Ansicht nähme der Server kein Einloggen an. */
const LOGIN = /\/(einloggen|anmelden|einladung|neues-passwort|einrichten)\/?$/;
export const endetAnsicht = (pfad: string): boolean => LOGIN.test(pfad);

/** Beim Laden der App. Ausgeloggt oder auf einer Login-Seite ist die Ansicht vorbei. */
export function ansichtBeimLaden(echt: boolean, pfad: string): Elternansicht | null {
	if (echt && !endetAnsicht(pfad)) return ansichtAus(gemerkt());
	ansichtMerken(null);
	return null;
}
/** Nur Tests ändern das nach dem Laden. */
export const ansicht: { jetzt: Elternansicht | null } = {
	jetzt: ansichtBeimLaden(geraet.echt, globalThis.location?.pathname ?? '/')
};
export const inElternansicht = (): boolean => ansicht.jetzt !== null;
export const ansichtKopf = (): Record<string, string> =>
	ansicht.jetzt ? { 'X-Elternansicht': encodeURIComponent(ansicht.jetzt.gruppe.id) } : {};

/** Diese Seiten gehören zum eigenen Konto, nicht zur Beispielfamilie. */
const EIGENES_KONTO: ReadonlySet<string> = new Set(['/konto', '/konto/einladen']);
export const nichtInAnsicht = (seite: string | null): boolean =>
	inElternansicht() && seite !== null && EIGENES_KONTO.has(seite.split(/[?#]/)[0]);
