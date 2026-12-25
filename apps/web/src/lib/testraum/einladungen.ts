/** Einladungen und Registrieren (Entscheidung 0010). Rechte prüft immer der Server. */
import {
	auswerten,
	emailForm,
	mitBeweis,
	neuesPasswort,
	post,
	ruf,
	type Antwort,
	type Beweis,
	type Ergebnis,
	type RollenArt
} from './konto';
import { API } from './verbindung';

export const ROLLE_TEXT: Record<RollenArt, string> = {
	admin: 'Admin',
	verantwortlich: 'Jungschar-Verantwortliche*r',
	gl: 'Gruppenleitung',
	minis: 'Minis-Verantwortliche*r',
	eltern: 'Elternteil',
	jugend: 'Mitglied ab 14'
};
/** Diese Rollen gelten immer für eine bestimmte Gruppe. */
export const JE_GRUPPE: readonly RollenArt[] = ['gl', 'eltern', 'jugend'];
export const LEITUNG: readonly RollenArt[] = ['admin', 'verantwortlich', 'gl', 'minis'];
export const rolleText = (art: RollenArt, gruppenname: string): string =>
	gruppenname ? `${ROLLE_TEXT[art]}, ${gruppenname}` : ROLLE_TEXT[art];

export type Als = 'eltern' | 'jugend';
export type Einladung = {
	/** `person`: gibt die Rolle sofort. `gruppe`: Die Leitung bestätigt danach. */
	art: 'person' | 'gruppe';
	rolle: RollenArt | '';
	gruppenname: string;
	/** Gilt die Einladung für ein bestimmtes Kind, sonst leer. */
	kindname: string;
	/** Mitglied ohne eingetragenes Geburtsdatum: Dann fragt die Seite danach. */
	datumFehlt: boolean;
	bis: number;
	/** Führt in den Testbereich, nicht in den echten Betrieb (Entscheidung 0014). */
	testbereich: boolean;
};
/** Beim Gruppen-Code: um wen es geht. */
export type KindName = { vorname: string; nachname: string };

/** Nimmt auch den ganzen eingefügten Link an. */
export const codeAus = (eingabe: string): string =>
	eingabe.trim().slice(eingabe.trim().lastIndexOf('#') + 1);
/** Der Code steht hinter `#`: Diesen Teil schickt der Browser nie an einen Server. */
export const einladungsLink = (seite: string, code: string): string => `${seite}#${code}`;

export const einladungAnsehen = (code: string) =>
	ruf<Einladung>('/ansehen', { code: codeAus(code) }, 'einladung');
export const einladungAnnehmen = (
	code: string,
	als?: Als,
	kind?: KindName,
	geburtsdatum?: string
) =>
	ruf<{ ok: true }>('/annehmen', { code: codeAus(code), als, ...kind, geburtsdatum }, 'einladung');

export async function registrieren(d: {
	code: string;
	name: string;
	email: string;
	passwort: string;
	als?: Als;
	kind?: KindName;
	geburtsdatum?: string;
}): Promise<Exclude<Ergebnis, { art: 'code' }>> {
	const neu = await neuesPasswort(d.passwort);
	if (!neu) return { art: 'geraet' };
	try {
		const { name, als, kind, geburtsdatum } = d;
		const daten = {
			code: codeAus(d.code),
			name,
			als,
			...kind,
			geburtsdatum,
			email: emailForm(d.email),
			...neu
		};
		const e = await auswerten(await post('/registrieren', daten, 'einladung'));
		return e.art === 'code' ? { art: 'netz' } : e;
	} catch {
		return { art: 'netz' };
	}
}

/** Einmaliger Link für den ersten Admin im echten Betrieb (Entscheidung 0014). */
export const einrichtungAnsehen = (code: string) =>
	ruf<{ ok: true }>('/ansehen', { code }, 'einrichtung');
export async function einrichten(d: {
	code: string;
	name: string;
	email: string;
	passwort: string;
}): Promise<Exclude<Ergebnis, { art: 'code' }>> {
	const neu = await neuesPasswort(d.passwort);
	if (!neu) return { art: 'geraet' };
	try {
		const daten = { code: d.code, name: d.name, email: emailForm(d.email), ...neu };
		const e = await auswerten(await post('/anlegen', daten, 'einrichtung'));
		return e.art === 'code' ? { art: 'netz' } : e;
	} catch {
		return { art: 'netz' };
	}
}

export type Uebersicht = {
	admin: boolean;
	gruppen: { id: string; name: string }[];
	einladungen: {
		id: string;
		art: 'person' | 'gruppe';
		rolle: RollenArt | '';
		gruppe: string;
		fuer: string;
		kindname: string;
		bis: number;
	}[];
	anfragen: {
		id: string;
		art: Als;
		gruppe: string;
		erstellt: number;
		/** Name des Kindes bzw. Mitglieds; leer bei alten Anfragen. */
		vorname: string;
		nachname: string;
		/** Eigene Angabe eines Mitglieds, bei Eltern leer. */
		geburtsdatum: string | null;
		name: string;
		email: string;
	}[];
	konten: {
		id: string;
		name: string;
		email: string;
		testkonto: boolean;
		/** Passkey oder zweiter Faktor eingerichtet. */
		geschuetzt: boolean;
		ich: boolean;
		rollen: { art: RollenArt; gruppe: string }[];
		kinder: string[];
	}[];
};
export async function uebersichtHolen(): Promise<Antwort<Uebersicht>> {
	try {
		const r = await fetch(`${API}/api/leitung`, {
			credentials: 'same-origin',
			cache: 'no-store',
			signal: AbortSignal.timeout(15_000)
		});
		const d = await r.json().catch(() => ({}));
		if (r.ok) return { art: 'ok', daten: d as Uebersicht };
		const fehler = (d as { fehler?: string }).fehler;
		return fehler === 'ausgeloggt' || fehler === 'kein-zutritt' || fehler === 'zweiter-faktor'
			? { art: fehler }
			: { art: 'netz' };
	} catch {
		return { art: 'netz' };
	}
}
export type Neu = { code: string; bis: number };
const leitung = <T>(pfad: string, daten: unknown) => ruf<T>(pfad, daten, 'leitung');
export const einladen = (rolle: RollenArt, gruppe: string, fuer: string, kind?: string) =>
	leitung<Neu>('/einladen', { rolle, gruppe, fuer, kind });
export const gruppenCodeErstellen = (gruppe: string) => leitung<Neu>('/gruppencode', { gruppe });
export const zurueckziehen = (id: string) => leitung<{ ok: true }>('/zurueckziehen', { id });
export const anfrageBeantworten = (id: string, annehmen: boolean, kind?: string) =>
	leitung<{ ok: true }>('/anfrage', { id, annehmen, kind });
export const kontoEntfernen = (id: string, email: string, beweis: Beweis) =>
	mitBeweis<{ ok: true }>('/entfernen', email, beweis, { id }, 'leitung');
/** Admin-Rechte geben oder nehmen (Entscheidung 0014). */
export const adminSetzen = (id: string, an: boolean, email: string, beweis: Beweis) =>
	mitBeweis<{ ok: true }>('/admin', email, beweis, { id, an }, 'leitung');
/** Link, mit dem jemand sein vergessenes Passwort selbst neu setzt. */
export const passwortLink = (id: string, email: string, beweis: Beweis) =>
	mitBeweis<Neu>('/passwort-link', email, beweis, { id }, 'leitung');
