/**
 * Abgleich der berechneten OÖ-Ferien mit dem Bildungsministerium (User-Idee
 * 28.11.: „Link, nur die Jahreszahl ändern“). Das BMB veröffentlicht jedes
 * Schuljahr unter derselben Adresse mit anderer Jahreszahl, z. B.
 * …/termine/ferientermine_26_27.html. Diese Datei liest die Termine für
 * Oberösterreich aus der Seite; abgerufen wird sie von
 * `bmbFerien.netz.spec.ts` (`npm run ferien:abgleich`), später vom Backend
 * einmal im Jahr. Der Browser selbst darf die Seite nicht laden (CORS).
 */
import { ooeFerienImSchuljahr, type FerienTeil } from './ferien';

const kurz = (jahr: number) => String(jahr).slice(2);

/** BMB-Seite des Schuljahres `jahr`/`jahr + 1`. */
export const bmbFerienAdresse = (jahr: number): string =>
	`https://www.bmb.gv.at/Themen/schule/schulpraxis/termine/ferientermine_${kurz(jahr)}_${kurz(jahr + 1)}.html`;

const TEILE: [FerienTeil, string][] = [
	['herbst', 'Herbstferien'],
	['weihnachten', 'Weihnachtsferien'],
	['semester', 'Semesterferien'],
	['ostern', 'Osterferien'],
	['pfingsten', 'Pfingstferien'],
	['sommer', 'Sommerferien']
];

const MONATE: Record<string, number> = {
	Jänner: 1,
	Januar: 1,
	Februar: 2,
	März: 3,
	April: 4,
	Mai: 5,
	Juni: 6,
	Juli: 7,
	August: 8,
	September: 9,
	Oktober: 10,
	November: 11,
	Dezember: 12
};
const MONAT = Object.keys(MONATE).join('|');
const DATUM = String.raw`(\d{1,2})\.\s*(${MONAT})\s*(\d{4})`;
/** „15. Februar 2027 bis 20. Februar 2027, Oberösterreich, …“; Gruppe 7 = Länder. */
const SPANNE = new RegExp(String.raw`${DATUM}\s*bis\s*${DATUM},?\s*([^\d]*)`, 'g');
/** Überschrift der Ferienart nur, wo gleich ein Datum folgt (nicht in Menü oder Titel). */
const KOPF = new RegExp(
	String.raw`(${TEILE.map(([, w]) => w).join('|')})(?=\s*(?:\d\)\s*)?(?:Hauptferien\s*)?\d{1,2}\.)`,
	'g'
);

const tag = (t: string, m: string, j: string) =>
	`${j}-${String(MONATE[m]).padStart(2, '0')}-${t.padStart(2, '0')}`;

/** Sichtbarer Text einer HTML-Seite, Leerraum zusammengefasst. */
export function seitenText(html: string): string {
	return (
		html
			.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
			.replace(/<[^>]+>/g, ' ')
			// Zeichen-Codes wie „&#xa0;“ (so schreibt das BMB Leerzeichen) vorher auflösen.
			.replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
			.replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
			.replace(/&nbsp;/g, ' ')
			.replace(/&auml;/g, 'ä')
			.replace(/&ouml;/g, 'ö')
			.replace(/&uuml;/g, 'ü')
			.replace(/&amp;/g, '&')
			.replace(/\s+/g, ' ')
	);
}

/**
 * Die OÖ-Termine aus der BMB-Seite: je Ferienart die Spanne, die für
 * Oberösterreich oder „alle Bundesländer“ gilt. Fehlt eine, fehlt der Eintrag.
 */
export function bmbOoeFerien(html: string): Partial<Record<FerienTeil, [string, string]>> {
	const text = seitenText(html);
	const ergebnis: Partial<Record<FerienTeil, [string, string]>> = {};
	const koepfe = [...text.matchAll(KOPF)].map((m) => ({ wort: m[1], ab: m.index }));
	koepfe.forEach((k, i) => {
		const teil = TEILE.find(([, w]) => w === k.wort)![0];
		if (ergebnis[teil]) return;
		const bis = koepfe[i + 1]?.ab ?? text.length;
		for (const m of text.slice(k.ab, bis).matchAll(SPANNE)) {
			if (!/Oberösterreich|alle Bundesländer/.test(m[7])) continue;
			ergebnis[teil] = [tag(m[1], m[2], m[3]), tag(m[4], m[5], m[6])];
			break;
		}
	});
	return ergebnis;
}

/**
 * Unterschiede zwischen BMB und Rechnung für ein Schuljahr, als lesbare
 * Sätze; leer, wenn alles stimmt.
 */
export function ferienAbweichungen(jahr: number, html: string): string[] {
	const bmb = bmbOoeFerien(html);
	return ooeFerienImSchuljahr(jahr).flatMap((f) => {
		const teil = TEILE.find(([, w]) => w === f.name)![0];
		const amt = bmb[teil];
		if (!amt) return [`${f.name}: auf der BMB-Seite nicht gefunden`];
		return amt[0] === f.von && amt[1] === f.bis
			? []
			: [`${f.name}: BMB ${amt[0]} bis ${amt[1]}, berechnet ${f.von} bis ${f.bis}`];
	});
}
