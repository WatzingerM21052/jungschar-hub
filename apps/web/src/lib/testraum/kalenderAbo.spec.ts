import { expect, test } from 'vitest';
import { aboLinks } from './kalenderAbo';

test('Kalender-Abo: Adressen für Handy, Google und zum Kopieren', () => {
	const l = aboLinks('https://app.example', 'abc');
	expect(l.https).toBe('https://app.example/api/kalender-abo/datei/abc.ics');
	expect(l.webcal).toBe('webcal://app.example/api/kalender-abo/datei/abc.ics');
	expect(new URL(l.google).searchParams.get('cid')).toBe(l.webcal);
});
