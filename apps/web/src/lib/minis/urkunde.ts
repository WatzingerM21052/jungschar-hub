/**
 * Urkunden für Minis (Entscheidung 28.11., Issue #146): drei Anlässe
 * (Aufnahme, Jubiläum, Abschied) in drei Stilen zur Wahl – feierlich-
 * klassisch, fröhlich-jugendlich und „Mit Bild“ (Kirchweg-Szene, Wunsch
 * 28.11.: weniger weiß; Texte wie feierlich). Reine Texte ohne Zustand. Der Abschied
 * ersetzt das bisherige Dankesblatt (P9f2b §3.4); die Überschrift bleibt
 * „Danke, Name!“. Keine Gender-Formen nötig: Es heißt überall „Mini“.
 */
export type UrkundeAnlass = 'aufnahme' | 'jubilaeum' | 'abschied';
export type UrkundeStil = 'feierlich' | 'froehlich' | 'bild';

export const URKUNDE_ANLAESSE: readonly { wert: UrkundeAnlass; text: string }[] = [
	{ wert: 'aufnahme', text: 'Aufnahme' },
	{ wert: 'jubilaeum', text: 'Jubiläum' },
	{ wert: 'abschied', text: 'Abschied' }
];
export const URKUNDE_STILE: readonly { wert: UrkundeStil; text: string }[] = [
	{ wert: 'feierlich', text: 'Feierlich' },
	{ wert: 'froehlich', text: 'Fröhlich' },
	{ wert: 'bild', text: 'Mit Bild' }
];

export const istAnlass = (s: string | null): s is UrkundeAnlass =>
	URKUNDE_ANLAESSE.some((a) => a.wert === s);
export const istStil = (s: string | null): s is UrkundeStil =>
	URKUNDE_STILE.some((a) => a.wert === s);

/** Nur gegen Tippfehler, kein fachliches Limit. */
export const JUBILAEUM_MAX = 99;

export type UrkundeDaten = {
	anlass: UrkundeAnlass;
	name: string;
	/** Aufnahme: Tag der Aufnahme (JJJJ-MM-TT). */
	seit?: string;
	/** Abschied: „September 2024 bis Juni 2026“. */
	zeitraum?: string;
	dienste: number;
	/** Jubiläum: ganze Jahre als Mini (mindestens 1). */
	jahre?: number;
};

export type UrkundeText = {
	/** Kleine Zeile über dem Namen, z. B. „Urkunde“. */
	ueberzeile: string;
	titel: string;
	unterzeile?: string;
	/** Große Zahl in der Mitte, z. B. „42 Dienste“. */
	zahl?: string;
	text: string;
};

const MONATE = [
	'Jänner',
	'Februar',
	'März',
	'April',
	'Mai',
	'Juni',
	'Juli',
	'August',
	'September',
	'Oktober',
	'November',
	'Dezember'
];
/** „3. März 2026“ (ohne Zeitzone, aus JJJJ-MM-TT). */
export function datumUrkunde(tag: string): string {
	const [j, m, t] = tag.slice(0, 10).split('-').map(Number);
	return `${t}. ${MONATE[m - 1]} ${j}`;
}

const dienste = (n: number) => (n === 1 ? '1 Dienst' : `${n} Dienste`);
const jahre = (n: number) => (n === 1 ? '1 Jahr' : `${n} Jahre`);

/** Ganze Jahre zwischen zwei Tagen (JJJJ-MM-TT), mindestens 1. */
export function volleJahre(von: string, bis: string): number {
	const [j1, m1, t1] = von.split('-').map(Number);
	const [j2, m2, t2] = bis.split('-').map(Number);
	const n = j2 - j1 - (m2 < m1 || (m2 === m1 && t2 < t1) ? 1 : 0);
	return Math.min(JUBILAEUM_MAX, Math.max(1, n));
}

export function urkundeText(d: UrkundeDaten, stil: UrkundeStil): UrkundeText {
	const fein = stil !== 'froehlich';
	switch (d.anlass) {
		case 'aufnahme':
			return fein
				? {
						ueberzeile: 'Urkunde zur Aufnahme',
						titel: d.name,
						unterzeile: d.seit ? `ist seit ${datumUrkunde(d.seit)} Mini unserer Pfarre` : undefined,
						text: 'Mit dieser Urkunde nehmen wir dich in die Gemeinschaft der Ministrantinnen und Ministranten auf. Gott segne deinen Dienst am Altar.'
					}
				: {
						ueberzeile: 'Willkommen im Team!',
						titel: d.name,
						unterzeile: d.seit ? `Ab ${datumUrkunde(d.seit)} bist du Mini.` : undefined,
						text: 'Schön, dass du dabei bist! Wir freuen uns auf viele Gottesdienste mit dir.'
					};
		case 'jubilaeum': {
			const j = d.jahre ?? 1;
			return fein
				? {
						ueberzeile: 'Urkunde',
						titel: d.name,
						unterzeile: `${jahre(j)} Mini in unserer Pfarre`,
						zahl: dienste(d.dienste),
						text: 'Für deine Treue und deinen Dienst am Altar danken wir dir von Herzen.'
					}
				: {
						ueberzeile: `Juhu, ${jahre(j)}!`,
						titel: d.name,
						unterzeile: `${jahre(j)} Mini – und kein bisschen müde.`,
						zahl: dienste(d.dienste),
						text: 'Danke, dass du so oft dabei warst. Mach weiter so!'
					};
		}
		case 'abschied':
			return fein
				? {
						ueberzeile: 'Urkunde des Dankes',
						titel: `Danke, ${d.name}!`,
						unterzeile: d.zeitraum,
						zahl: dienste(d.dienste),
						text: 'Du hast unsere Gottesdienste mitgetragen. Für deinen treuen Dienst als Mini sagen wir von Herzen Vergelt’s Gott.'
					}
				: {
						ueberzeile: 'Das war super!',
						titel: `Danke, ${d.name}!`,
						unterzeile: d.zeitraum,
						zahl: dienste(d.dienste),
						text: 'Danke für deinen Dienst als Mini. Du hast unsere Gottesdienste mitgetragen, und wir freuen uns, wenn wir uns weiter sehen.'
					};
	}
}
