import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/navigation', () => ({ afterNavigate: () => {}, beforeNavigate: () => {} }));
import { kommtZurueck } from './listeMerken.ts';

describe('kommtZurueck', () => {
	it('mit „Zurück“ im Verlauf und mit dem Link auf der Detailseite', () => {
		expect(kommtZurueck('popstate', '/kalender', '/spiele')).toBe(true);
		expect(kommtZurueck('link', '/spiele/pinguinspiel', '/spiele')).toBe(true);
	});
	it('nicht, wenn man die Liste neu öffnet', () => {
		expect(kommtZurueck('link', '/', '/spiele')).toBe(false);
		expect(kommtZurueck('link', '/spielgeschichten/s1', '/spiele')).toBe(false);
		expect(kommtZurueck('enter', undefined, '/spiele')).toBe(false);
	});
});
