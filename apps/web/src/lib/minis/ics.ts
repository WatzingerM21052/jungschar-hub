/**
 * Kalender-Export der eigenen Dienste (Rework P9e, Spez. §3) als Text nach
 * RFC 5545. Reine Funktion: `jetzt` kommt von außen. In der Datei stehen
 * keine Namen (E-P9e-6), nur Titel, Zeit und Ort.
 */

/**
 * Ein Dienst für den Export. `start` und `ende` sind Ortszeit
 * „JJJJ-MM-TTTHH:MM“; ohne `ende` dauert der Termin 60 Minuten.
 * P9f2a: Proben und Mini-Stunden (`probe`) stehen ohne „Ministrieren:“ in der
 * Datei, mit der Erinnerung „Minis“.
 */
export type IcsTermin = {
	id: string;
	start: string;
	ende?: string;
	titel: string;
	ort: string;
	probe?: true;
};

export const ICS_DATEINAME = 'minis-dienste.ics';

const CRLF = '\r\n';
const ZONE = 'Europe/Vienna';
const DAUER_MINUTEN = 60;
/** Stunden von 18:00 am Vortag bis Mitternacht. */
const VORTAG_STUNDEN = 6;

const maske = (text: string): string =>
	text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Zeilen über 75 Oktette falten; Folgezeilen beginnen mit einem Leerzeichen. */
function falten(zeile: string): string {
	const enc = new TextEncoder();
	const teile: string[] = [];
	let teil = '';
	let oktette = 0;
	for (const zeichen of zeile) {
		const n = enc.encode(zeichen).length;
		const grenze = teile.length ? 74 : 75;
		if (oktette + n > grenze) {
			teile.push(teil);
			teil = '';
			oktette = 0;
		}
		teil += zeichen;
		oktette += n;
	}
	teile.push(teil);
	return teile.join(`${CRLF} `);
}

/** „20261122T093000“ aus „2026-11-22T09:30“. */
const kompakt = (lokal: string): string => `${lokal.slice(0, 16).replace(/[-:]/g, '')}00`;

/** Ortszeit plus Minuten, ohne Zeitzonen-Rechnung (reine Uhr-Rechnung). */
function plusMinuten(lokal: string, minuten: number): string {
	const [j, m, t, h, mi] = lokal.slice(0, 16).split(/[-T:]/).map(Number);
	return new Date(Date.UTC(j, m - 1, t, h, mi + minuten)).toISOString().slice(0, 16);
}

/** „20261116T092021Z“ */
const stempel = (d: Date): string => `${d.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;

/** Abstand vom Beginn zurück bis 18:00 am Vortag, z. B. „-PT15H30M“. */
function vortagAbstand(start: string): string {
	const minuten =
		Number(start.slice(11, 13)) * 60 + Number(start.slice(14, 16)) + VORTAG_STUNDEN * 60;
	return `-PT${Math.floor(minuten / 60)}H${minuten % 60}M`;
}

const zeitzone = [
	'BEGIN:VTIMEZONE',
	`TZID:${ZONE}`,
	'BEGIN:DAYLIGHT',
	'TZOFFSETFROM:+0100',
	'TZOFFSETTO:+0200',
	'TZNAME:CEST',
	'DTSTART:19700329T020000',
	'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU',
	'END:DAYLIGHT',
	'BEGIN:STANDARD',
	'TZOFFSETFROM:+0200',
	'TZOFFSETTO:+0100',
	'TZNAME:CET',
	'DTSTART:19701025T030000',
	'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU',
	'END:STANDARD',
	'END:VTIMEZONE'
];

function termin(t: IcsTermin, jetzt: Date): string[] {
	return [
		'BEGIN:VEVENT',
		`UID:${t.id}@jungschar-hub`,
		`DTSTAMP:${stempel(jetzt)}`,
		`DTSTART;TZID=${ZONE}:${kompakt(t.start)}`,
		`DTEND;TZID=${ZONE}:${kompakt(t.ende ?? plusMinuten(t.start, DAUER_MINUTEN))}`,
		`SUMMARY:${maske(t.probe ? t.titel : `Ministrieren: ${t.titel}`)}`,
		`LOCATION:${maske(t.ort)}`,
		'BEGIN:VALARM',
		'ACTION:DISPLAY',
		`DESCRIPTION:${t.probe ? 'Minis' : 'Ministrieren'}`,
		`TRIGGER:${vortagAbstand(t.start)}`,
		'END:VALARM',
		'END:VEVENT'
	];
}

/** Der Text der `.ics`-Datei für die gegebenen Dienste, in ihrer Reihenfolge. */
export function icsText(termine: readonly IcsTermin[], jetzt: Date): string {
	const zeilen = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//Jungschar-Hub//Minis//DE',
		'CALSCALE:GREGORIAN',
		'METHOD:PUBLISH',
		...zeitzone,
		...termine.flatMap((t) => termin(t, jetzt)),
		'END:VCALENDAR'
	];
	return zeilen.map(falten).join(CRLF) + CRLF;
}
