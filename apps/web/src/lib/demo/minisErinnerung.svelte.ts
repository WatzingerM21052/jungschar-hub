/**
 * Einstellungen der Mini-Erinnerungen des angemeldeten Benutzerkontos
 * (Rework P9e, Spez. §2). Standard: beide an. Liest den Demo-Zustand, darum
 * im `$derived` bzw. im Template verwenden.
 */
import type { MinisErinnerungEinstellung } from '../minis/erinnerung';
import { demo, meineKennung } from './zustand.svelte';

const STANDARD: MinisErinnerungEinstellung = {
	wocheVorher: true,
	vortag: true
};

export function minisErinnerung(): MinisErinnerungEinstellung {
	return { ...STANDARD, ...demo.minisErinnerung[meineKennung()] };
}

export function minisErinnerungSetzen(teil: Partial<MinisErinnerungEinstellung>): void {
	demo.minisErinnerung[meineKennung()] = { ...minisErinnerung(), ...teil };
}
