/**
 * Einloggen mit Google oder GitHub (Entscheidung 0041). Alles Fremde passiert
 * auf deren Seite: Die App lädt von dort nie ein Skript oder Bild, und der
 * Anbieter erfährt erst beim Tippen etwas.
 */
import {
	codeMerken,
	holen,
	kontoHolen,
	mitBeweis,
	ohneTestraumMerken,
	ruf,
	type Antwort,
	type Beweis
} from './konto';

export type Anbieter = 'google' | 'github';
export const ANBIETER_NAME: Record<Anbieter, string> = { google: 'Google', github: 'GitHub' };
export type Verknuepft = { anbieter: Anbieter; erstellt: number; verwendet: number | null };
export type AnbieterStand = { moeglich: Anbieter[]; verknuepft: Verknuepft[] };

/** `null`: nicht erreichbar. */
export const anbieterHolen = () => holen<AnbieterStand>('/anbieter');

const DORT: Record<Anbieter, string> = {
	google: 'https://accounts.google.com/',
	github: 'https://github.com/'
};
/** Nur die echten Adressen der beiden, sonst nirgendwohin. */
export const richtigeAdresse = (a: Anbieter, adresse: unknown): adresse is string =>
	typeof adresse === 'string' && adresse.startsWith(DORT[a]);

/** Holt die Adresse beim Anbieter. Wer sie bekommt, öffnet sie mit `location.assign`. */
async function adresseAus(
	a: Anbieter,
	anfrage: Promise<Antwort<{ adresse: string }>>
): Promise<Antwort<string>> {
	const e = await anfrage;
	if (e.art !== 'ok') return e;
	return richtigeAdresse(a, e.daten.adresse)
		? { art: 'ok', daten: e.daten.adresse }
		: { art: 'netz' };
}
export const mitAnbieterEinloggen = (a: Anbieter) =>
	adresseAus(a, ruf(`/${a}/einloggen`, {}, 'anbieter'));
export const anbieterVerknuepfen = (a: Anbieter, email: string, beweis: Beweis) =>
	adresseAus(a, mitBeweis(`/${a}/verknuepfen`, email, beweis, {}, 'anbieter'));
export const anbieterLoesen = (a: Anbieter, email: string, beweis: Beweis) =>
	mitBeweis<{ verknuepft: Verknuepft[] }>(`/${a}/loesen`, email, beweis, {}, 'anbieter');

const ERGEBNISSE = [
	'ok',
	'code',
	'unbekannt',
	'vergeben',
	'abgelaufen',
	'abgebrochen',
	'fehler'
] as const;
export type Rueckkehr = { anbieter: Anbieter; ergebnis: (typeof ERGEBNISSE)[number] };

/** Kommt man gerade von Google oder GitHub zurück? Räumt die Adresse auf, damit Neuladen nichts wiederholt. */
export function rueckkehr(): Rueckkehr | null {
	const q = new URLSearchParams(location.search);
	const anbieter = q.get('anbieter') as Anbieter;
	const ergebnis = ERGEBNISSE.find((e) => e === q.get('ergebnis'));
	if (!(anbieter in ANBIETER_NAME) || !ergebnis) return null;
	history.replaceState(history.state, '', location.pathname);
	if (ergebnis === 'code') codeMerken();
	return { anbieter, ergebnis };
}

/** E-Mail des Kontos, in das man gerade gekommen ist. `null`: doch nicht. */
export async function eingeloggtAls(): Promise<string | null> {
	const k = await kontoHolen();
	if (!k) return null;
	ohneTestraumMerken(!k.testkonto);
	return k.email;
}

export function rueckkehrText({ anbieter, ergebnis }: Rueckkehr): string {
	const name = ANBIETER_NAME[anbieter];
	return {
		ok: `${name} ist verknüpft.`,
		code: '',
		unbekannt: `Dieses ${name}-Konto ist noch nicht verknüpft. Logg dich mit Passwort ein, verknüpfen kannst du es unter „Konto & Sicherheit“.`,
		vergeben: `Dieses ${name}-Konto gehört schon zu einem anderen Konto hier.`,
		abgelaufen: 'Das hat zu lange gedauert. Versuch es bitte noch einmal.',
		abgebrochen: 'Abgebrochen. Du kannst es jederzeit noch einmal versuchen.',
		fehler: `${name} hat gerade nicht geantwortet. Versuch es später noch einmal.`
	}[ergebnis];
}
