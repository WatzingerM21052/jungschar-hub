import { describe, expect, it } from 'vitest';
import { abzeichenMotive, gruppenBild } from '../bilder';
import { gruppenEmoji, istMotiv, motivAus } from './symbol';

const EIGEN = 'eigen:0b0e3b1e-9a7e-4a62-8f0f-2f6f5b0c9d11';
describe('Symbol einer Gruppe', () => {
	it('in Listen steht nur ein Emoji, nie die Kennung eines Bildes', () => {
		expect(gruppenEmoji('🦊')).toBe('🦊');
		for (const s of [undefined, '', 'motiv:tierpark', EIGEN]) expect(gruppenEmoji(s)).toBe('');
	});
	it('kennt Aufnäher und eigene Bilder', () => {
		for (const m of abzeichenMotive) {
			expect(motivAus(`motiv:${m.id}`)).toBe(m.id);
			expect(gruppenBild(`motiv:${m.id}`)).toContain(`abzeichen/${m.id}.svg`);
		}
		expect(gruppenBild(EIGEN)).toMatch(/\/api\/bilder\/.*klein#rund$/);
		for (const s of ['', '🦊']) expect(gruppenBild(s)).toBeUndefined();
		for (const s of ['motiv:', 'motiv:../x', 'motiv:<b>']) expect(istMotiv(s)).toBe(false);
	});
});
