import { describe, expect, it } from 'vitest';
import { FILM_MAX, FILM_SEKUNDEN as AM_SERVER } from '../../../api/src/film';
import { dateiFehler } from './dateien';
import { FILM_SEKUNDEN, filmDauer, filmMasse, istFilm } from './film';

const datei = (name: string, type = '') => new File(['x'], name, { type });

describe('Videos in Alben', () => {
	it.each([
		[3840, 2160, 1280, 720],
		[1080, 1920, 720, 1280],
		[640, 480, 640, 480],
		[1919, 1079, 1280, 720],
		[101, 51, 102, 52]
	])('%i × %i wird %i × %i', (b, h, width, height) =>
		expect(filmMasse(b, h)).toEqual({ width, height })
	);

	it('zwei Minuten in voller Qualität passen sicher in die Grenze des Servers', () => {
		expect(FILM_SEKUNDEN).toBe(AM_SERVER);
		expect(((2_200_000 + 128_000) / 8) * FILM_SEKUNDEN * 1.2).toBeLessThan(FILM_MAX);
	});

	it('erkennt Videos und lässt sie nur in Alben zu', () => {
		expect(istFilm(datei('IMG_1.MOV'))).toBe(true);
		expect(istFilm(datei('a.jpg', 'image/jpeg'))).toBe(false);
		expect(dateiFehler(datei('a.mp4', 'video/mp4'), 'foto')).toBeUndefined();
		expect(dateiFehler(datei('a.mp4', 'video/mp4'), 'dokument')).toMatch(/Nur PDF/);
	});

	it('zeigt die Dauer kurz', () => {
		expect([5, 65, 120].map(filmDauer)).toEqual(['0:05', '1:05', '2:00']);
	});
});
