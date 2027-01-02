import type { Konto, Rolle } from '../demo/konten';
import type { KontoStand } from '../testraum/konto';
import type { RollenArt } from '../testraum/konto';
import type { Person, Stufe } from '../verwaltung/modell';

/*
 * Aus dem Konto am Server wird die Person, mit der die App arbeitet
 * (Entscheidung 0015). Reine Funktionen: Was jemand darf, prüft immer der Server.
 */

/** Von der stärksten zur schwächsten. */
const STUFEN: readonly Stufe[] = ['admin', 'verantwortlich', 'gl', 'minis'];
const TITEL: Record<RollenArt, string> = {
	admin: 'Admin',
	verantwortlich: 'Jungschar-Verantwortliche*r',
	gl: 'Leiter*in',
	minis: 'Minis-Verantwortliche*r',
	eltern: 'Elternteil',
	jugend: 'Mitglied'
};
const FARBE: Record<Rolle, string> = {
	leitung: 'var(--farbe-petrol-900)',
	eltern: 'var(--akzent)',
	jugend: 'var(--farbe-kind-1)'
};

const hat = (k: KontoStand, art: RollenArt) => k.rollen.some((r) => r.art === art);

/** Leitungsrechte gelten nur mit Passkey oder Code (Entscheidung 0010). */
export const stufeVon = (k: KontoStand): Stufe | undefined =>
	k.stark ? STUFEN.find((s) => hat(k, s)) : undefined;

/**
 * Admin und Verantwortliche: Nur sie dürfen an den Inhalten alles ändern
 * (Entscheidung 0015). Wen das Testkonto einlädt, der bleibt im Testbereich,
 * und den lässt der Server nicht an die Inhalte des echten Betriebs.
 */
export const verwaltet = (k: KontoStand): boolean =>
	!k.testbereich && ['admin', 'verantwortlich'].includes(stufeVon(k) ?? '');

/**
 * Wer mit den Inhalten am Server arbeitet und den Leitungsraum hat: die
 * Verwaltung und Gruppenleitungen (Entscheidung 0036). Was eine Gruppenleitung
 * ändern darf, prüft der Server je Datensatz.
 */
export const imLeitungsraum = (k: KontoStand): boolean =>
	!k.testbereich && ['admin', 'verantwortlich', 'gl'].includes(stufeVon(k) ?? '');

/** Reine Minis-Verantwortliche haben nur ihren Dienstplan, ohne Leitungsraum. */
export function rolleVon(k: KontoStand): Rolle {
	if (imLeitungsraum(k)) return 'leitung';
	const selbst = hat(k, 'jugend') || k.kinder.some((x) => x.art === 'selbst');
	return selbst && !hat(k, 'eltern') ? 'jugend' : 'eltern';
}

export const personVon = (k: KontoStand): Person | undefined => {
	const stufe = stufeVon(k);
	if (!stufe || !imLeitungsraum(k)) return undefined;
	return {
		...{ id: k.id, name: k.name, stufe, minis: hat(k, 'minis') || undefined },
		...(k.entzogen?.length ? { eingeschraenkt: [...k.entzogen] } : {})
	};
};

export const initialen = (name: string): string => {
	const worte = name.trim().split(/\s+/).filter(Boolean);
	const erste = worte[0]?.[0] ?? '?';
	return (erste + (worte.length > 1 ? worte.at(-1)![0] : '')).toLocaleUpperCase('de');
};

/** Wie Kopfleiste, Profil und Begrüßung das Konto zeigen. */
export function anzeigeVon(k: KontoStand): Konto {
	const rolle = rolleVon(k);
	const art = stufeVon(k) ?? (rolle === 'jugend' ? 'jugend' : 'eltern');
	return {
		rolle,
		titel: TITEL[art],
		name: k.name,
		email: k.email,
		initialen: initialen(k.name),
		farbe: FARBE[rolle],
		start: rolle === 'leitung' ? '/leitung' : '/'
	};
}
