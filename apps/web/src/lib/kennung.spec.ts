import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.useRealTimers());

it('bleibt eindeutig, auch wenn zwei Geräte im selben Augenblick bei 1 beginnen', async () => {
	vi.useFakeTimers({ now: new Date('2026-12-12T10:00:00') });
	const alle = new Set<string>();
	for (let geraet = 0; geraet < 50; geraet++) {
		vi.resetModules();
		const { neueKennung } = await import('./kennung');
		alle.add(neueKennung('s')).add(neueKennung('s'));
	}
	expect(alle.size).toBe(100);
	for (const k of alle) expect(k).toMatch(/^s-[a-z0-9]+-[12]-[0-9a-f]{8}$/);
});
