import { describe, expect, it } from 'vitest';
import { icsText, type IcsTermin } from './ics';

const jetzt = new Date('2026-11-16T09:20:21.000Z');
const winter: IcsTermin = {
	id: 'm-1122',
	start: '2026-11-22T09:30',
	titel: 'Pfarrgottesdienst',
	ort: 'Pfarrkirche Hofkirchen an der Trattnach'
};
const sommer: IcsTermin = {
	id: 'm-0705',
	start: '2027-07-04T19:00',
	titel: 'Abendmesse; mit Chor, Orgel\nund Band',
	ort: 'Pfarrkirche'
};
const zeilen = (text: string) => text.split('\r\n');

describe('icsText', () => {
	it('P9f2a: mit `ende` gilt DTEND daraus; Proben ohne „Ministrieren:“', () => {
		const z = zeilen(
			icsText(
				[
					{
						id: 'p-1',
						start: '2026-12-04T16:00',
						ende: '2026-12-04T17:30',
						titel: 'Mini-Stunde',
						ort: 'Pfarrheim',
						probe: true
					}
				],
				jetzt
			)
		);
		expect(z).toContain('DTSTART;TZID=Europe/Vienna:20261204T160000');
		expect(z).toContain('DTEND;TZID=Europe/Vienna:20261204T173000');
		expect(z).toContain('SUMMARY:Mini-Stunde');
		expect(z).toContain('DESCRIPTION:Minis');
		expect(z.some((x) => x.includes('Ministrieren'))).toBe(false);
	});

	it('Rahmen, CRLF und Zeitzone', () => {
		const text = icsText([winter], jetzt);
		expect(text.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
		expect(text.endsWith('END:VCALENDAR\r\n')).toBe(true);
		expect(text.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/);
		const z = zeilen(text);
		expect(z).toContain('TZID:Europe/Vienna');
		expect(z).toContain('BEGIN:DAYLIGHT');
		expect(z).toContain('BEGIN:STANDARD');
		expect(z.filter((x) => x === 'BEGIN:VEVENT')).toHaveLength(1);
	});

	it('Termin: feste UID, Ortszeit mit TZID, 60 Minuten, Stempel aus jetzt', () => {
		const z = zeilen(icsText([winter], jetzt));
		expect(z).toContain('UID:m-1122@jungschar-hub');
		expect(z).toContain('DTSTAMP:20261116T092021Z');
		expect(z).toContain('DTSTART;TZID=Europe/Vienna:20261122T093000');
		expect(z).toContain('DTEND;TZID=Europe/Vienna:20261122T103000');
		expect(z).toContain('SUMMARY:Ministrieren: Pfarrgottesdienst');
		expect(z).toContain('LOCATION:Pfarrkirche Hofkirchen an der Trattnach');
	});

	it('Sommerzeit: dieselbe Ortszeit, Ende über die volle Stunde', () => {
		const z = zeilen(icsText([sommer], jetzt));
		expect(z).toContain('DTSTART;TZID=Europe/Vienna:20270704T190000');
		expect(z).toContain('DTEND;TZID=Europe/Vienna:20270704T200000');
	});

	it('Erinnerung am Vortag um 18:00 als Abstand zum Beginn', () => {
		const z = zeilen(icsText([winter], jetzt));
		expect(z).toContain('BEGIN:VALARM');
		expect(z).toContain('ACTION:DISPLAY');
		expect(z).toContain('TRIGGER:-PT15H30M');
		expect(zeilen(icsText([sommer], jetzt))).toContain('TRIGGER:-PT25H0M');
	});

	it('maskiert Komma, Strichpunkt und Zeilenumbruch', () => {
		const text = icsText([sommer], jetzt).replace(/\r\n /g, '');
		expect(text).toContain('SUMMARY:Ministrieren: Abendmesse\\; mit Chor\\, Orgel\\nund Band');
	});

	it('faltet Zeilen über 75 Oktette, ohne Zeichen zu zerteilen', () => {
		const lang: IcsTermin = {
			...winter,
			titel: 'Fest der Jünger und Jüngerinnen '.repeat(6)
		};
		const text = icsText([lang], jetzt);
		const enc = new TextEncoder();
		for (const zeile of zeilen(text)) expect(enc.encode(zeile).length).toBeLessThanOrEqual(75);
		expect(text.replace(/\r\n /g, '')).toContain(`SUMMARY:Ministrieren: ${lang.titel}`);
	});

	it('mehrere Termine in der gegebenen Reihenfolge, keine Namen, keine Teilnehmer', () => {
		const text = icsText([winter, sommer], jetzt);
		expect(text.indexOf('m-1122')).toBeLessThan(text.indexOf('m-0705'));
		expect(text).not.toContain('ATTENDEE');
		expect(text).not.toMatch(/^DESCRIPTION:.*(Jonas|Sophie)/m);
	});

	it('leere Liste: gültiger Kalender ohne Termin', () => {
		const text = icsText([], jetzt);
		expect(text).not.toContain('BEGIN:VEVENT');
		expect(text.endsWith('END:VCALENDAR\r\n')).toBe(true);
	});
});
