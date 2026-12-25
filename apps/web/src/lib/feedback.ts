/**
 * Feedback & Kontakt (Rework P4, Spez. §5): drei Arten mit vorbelegtem
 * Betreff. Noch wird nichts verschickt und nichts gespeichert, mit Backend #38
 * geht es dann wirklich raus.
 */
import type { IconName } from './icons';

export const NOCH_NICHTS_VERSCHICKT = 'Noch wird nichts verschickt und nichts gespeichert.';

export type FeedbackArt = 'feedback' | 'fehler' | 'kontakt';

export const feedbackArten: {
	art: FeedbackArt;
	titel: string;
	hinweis: string;
	icon: IconName;
}[] = [
	{
		art: 'feedback',
		titel: 'Feedback geben',
		hinweis: 'Was gefällt dir, was fehlt dir?',
		icon: 'message-square'
	},
	{
		art: 'fehler',
		titel: 'Fehler melden',
		hinweis: 'Etwas funktioniert nicht oder sieht falsch aus.',
		icon: 'triangle-alert'
	},
	{
		art: 'kontakt',
		titel: 'Kontaktanfrage',
		hinweis: 'Eine Frage an das Team hinter dem Jungschar-Hub.',
		icon: 'mail'
	}
];

const betreffe: Record<FeedbackArt, string> = {
	feedback: 'Feedback zum Jungschar-Hub',
	fehler: 'Fehler im Jungschar-Hub',
	kontakt: 'Anfrage'
};

/** Vorbelegter Betreff, im Formular änderbar. */
export function feedbackBetreff(art: FeedbackArt): string {
	return betreffe[art];
}

/** Längste Nachricht in Zeichen. */
export const NACHRICHT_MAX = 2000;

/*
 * Browser vor System prüfen, in dieser Reihenfolge: Edge und Opera nennen auch
 * „Chrome“, Chrome nennt auch „Safari“, iOS nennt auch „Mac OS X“ und Android
 * auch „Linux“.
 */
const browser: [RegExp, string][] = [
	[/Edg(e|A|iOS)?\//, 'Edge'],
	[/OPR\/|Opera/, 'Opera'],
	[/Firefox\/|FxiOS\//, 'Firefox'],
	[/Chrome\/|CriOS\//, 'Chrome'],
	[/Version\/[\d.]+.*Safari\//, 'Safari']
];
const system: [RegExp, string][] = [
	[/iPhone|iPad|iPod/, 'iOS'],
	[/Android/, 'Android'],
	[/Windows/, 'Windows'],
	[/Mac OS X|Macintosh/, 'macOS'],
	[/Linux/, 'Linux']
];

/** Kurzform des User-Agents für „Fehler melden“, z. B. „Chrome · Windows“. */
export function geraetKurz(userAgent: string): string {
	const finde = (liste: [RegExp, string][]) =>
		liste.find(([muster]) => muster.test(userAgent))?.[1];
	const teile = [finde(browser), finde(system)].filter(Boolean);
	return teile.length ? teile.join(' · ') : 'Unbekanntes Gerät';
}
