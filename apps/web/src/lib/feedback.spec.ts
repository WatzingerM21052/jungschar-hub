import { describe, expect, it } from 'vitest';
import { feedbackArten, feedbackBetreff, geraetKurz } from './feedback';

describe('Feedback & Kontakt (Rework P4)', () => {
	it('Betreff je Art', () => {
		expect(feedbackBetreff('feedback')).toBe('Feedback zum Jungschar-Hub');
		expect(feedbackBetreff('fehler')).toBe('Fehler im Jungschar-Hub');
		expect(feedbackBetreff('kontakt')).toBe('Anfrage');
	});

	it('drei Arten mit diesen Titeln, je ein eigenes Icon', () => {
		expect(feedbackArten.map((a) => a.titel)).toEqual([
			'Feedback geben',
			'Fehler melden',
			'Kontaktanfrage'
		]);
		expect(new Set(feedbackArten.map((a) => a.icon)).size).toBe(3);
	});

	it('Gerät kurz: Browser und System, sonst „Unbekanntes Gerät“', () => {
		expect(
			geraetKurz(
				'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
			)
		).toBe('Chrome · Windows');
		expect(
			geraetKurz(
				'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
			)
		).toBe('Safari · iOS');
		expect(
			geraetKurz(
				'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
			)
		).toBe('Chrome · Android');
		expect(
			geraetKurz(
				'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'
			)
		).toBe('Edge · Windows');
		expect(
			geraetKurz(
				'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.1; rv:132.0) Gecko/20100101 Firefox/132.0'
			)
		).toBe('Firefox · macOS');
		expect(geraetKurz('')).toBe('Unbekanntes Gerät');
		expect(geraetKurz('irgendwas')).toBe('Unbekanntes Gerät');
	});
});
