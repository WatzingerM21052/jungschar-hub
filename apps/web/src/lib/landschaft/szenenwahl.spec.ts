import { describe, expect, it } from 'vitest';
import {
	aktuelleSzene,
	inSaison,
	mischen,
	naechsteSzene,
	type SzenenSpeicher
} from './szenenwahl.ts';
import { SZENEN } from './szenen-liste.ts';
import { EIGENE_WELTEN } from './ebenen.ts';
import { TAGESZEITEN } from '#lib/tageszeit.ts';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

function speicher(
	start: Record<string, string> = {}
): SzenenSpeicher & { daten: Record<string, string> } {
	const daten = { ...start };
	return { daten, lesen: (k) => daten[k] ?? null, schreiben: (k, v) => void (daten[k] = v) };
}

/** Wiederholbarer Zufall für die Tests. */
function zufall(seed: number) {
	let s = seed;
	return () => {
		s = (s * 16807) % 2147483647;
		return (s - 1) / 2147483646;
	};
}

const IDS = ['a', 'b', 'c', 'd', 'e'];

describe('Szenen-Kartenstapel', () => {
	it('zeigt jede Szene einmal, bevor eine wiederkommt', () => {
		const sp = speicher();
		const z = zufall(7);
		for (let runde = 0; runde < 20; runde++) {
			const gezogen = IDS.map(() => naechsteSzene(IDS, 'k', sp, z));
			expect([...gezogen].sort()).toEqual(IDS);
		}
	});

	it('wiederholt an der Stapelgrenze nie die letzte Szene', () => {
		const sp = speicher();
		const z = zufall(3);
		let vorher: string | undefined;
		for (let i = 0; i < 500; i++) {
			const jetzt = naechsteSzene(IDS, 'k', sp, z);
			expect(jetzt).not.toBe(vorher);
			vorher = jetzt;
		}
	});

	it('mischt wirklich (nicht immer dieselbe Reihenfolge)', () => {
		const folgen = new Set<string>();
		const z = zufall(11);
		for (let i = 0; i < 30; i++) folgen.add(mischen(IDS, z).join(''));
		expect(folgen.size).toBeGreaterThan(10);
	});

	it('wirft entfernte Szenen aus dem gespeicherten Stapel', () => {
		const sp = speicher({ k: JSON.stringify({ rest: ['alt', 'b'], zuletzt: 'a' }) });
		expect(naechsteSzene(IDS, 'k', sp, zufall(1))).toBe('b');
	});

	it('übersteht kaputten oder gesperrten Speicher', () => {
		const kaputt = speicher({ k: '{nicht json' });
		expect(IDS).toContain(naechsteSzene(IDS, 'k', kaputt, zufall(2)));
		const gesperrt: SzenenSpeicher = {
			lesen: () => {
				throw new Error('SecurityError');
			},
			schreiben: () => {
				throw new Error('QuotaExceeded');
			}
		};
		expect(IDS).toContain(naechsteSzene(IDS, 'k', gesperrt, zufall(2)));
	});

	it('aktuelle Szene: dieselbe wie zuletzt gezogen, ohne weiterzuziehen', () => {
		const sp = speicher();
		const z = zufall(5);
		const gezogen = naechsteSzene(IDS, 'k', sp, z);
		const vorher = sp.daten.k;
		expect(aktuelleSzene(IDS, 'k', sp, z)).toBe(gezogen);
		expect(aktuelleSzene(IDS, 'k', sp, z)).toBe(gezogen);
		expect(sp.daten.k).toBe(vorher);
	});

	it('aktuelle Szene: zieht, wenn noch keine da ist oder die alte fehlt', () => {
		const leer = speicher();
		expect(IDS).toContain(aktuelleSzene(IDS, 'k', leer, zufall(4)));
		const alt = speicher({ k: JSON.stringify({ rest: [], zuletzt: 'weg' }) });
		expect(IDS).toContain(aktuelleSzene(IDS, 'k', alt, zufall(4)));
	});

	it('liefert nichts ohne Szenen und die einzige bei nur einer', () => {
		expect(naechsteSzene([], 'k', speicher())).toBeUndefined();
		const sp = speicher();
		expect(naechsteSzene(['x'], 'k', sp)).toBe('x');
		expect(naechsteSzene(['x'], 'k', sp)).toBe('x');
	});
});

describe('Szenen-Liste', () => {
	const STATIC = join(process.cwd(), 'static', 'landschaft');

	it('hat für jede Welt (auch Wald) und jede Tageszeit 3–7 Szenen', () => {
		for (const welt of ['wald', ...EIGENE_WELTEN] as const)
			for (const zeit of TAGESZEITEN) {
				const n = SZENEN[welt][zeit].length;
				expect(n, `${welt}/${zeit}`).toBeGreaterThanOrEqual(3);
				expect(n, `${welt}/${zeit}`).toBeLessThanOrEqual(7);
			}
	});

	it('jede Szene hat ihre Datei, Licht nur abends oder nachts', () => {
		for (const [welt, zeiten] of Object.entries(SZENEN))
			for (const [zeit, liste] of Object.entries(zeiten))
				for (const s of liste) {
					expect(
						existsSync(join(STATIC, welt, `szene-${zeit}-${s.id}.svg`)),
						`${welt}/${s.id}`
					).toBe(true);
					if (s.licht) {
						expect(['abend', 'nacht']).toContain(zeit);
						expect(existsSync(join(STATIC, welt, `szene-${zeit}-${s.id}-licht.svg`))).toBe(true);
					}
				}
	});
});

describe('Szenen im Winter', () => {
	it('lassen in jeder Welt zu jeder Tageszeit mindestens zwei übrig, ohne Baden und Schlafsack', () => {
		for (const [welt, zeiten] of Object.entries(SZENEN))
			for (const [zeit, liste] of Object.entries(zeiten)) {
				const winter = inSaison(liste, 'winter').map((s) => s.id);
				expect(winter.length, `${welt} ${zeit}`).toBeGreaterThanOrEqual(2);
				expect(winter).not.toContain('schlafen');
				expect(winter).not.toContain('baden');
				expect(inSaison(liste, 'sommer')).toEqual(liste);
			}
	});
});
