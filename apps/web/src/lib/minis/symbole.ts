import type { IconName } from '#lib/icons.ts';
import type { ExtraArt, ProbeArt } from './extras';

/*
 * Icon je Art eines Minis-Termins (Rework P9f2b §0b.2): in „Demnächst“, in
 * den Arten-Kacheln der Dialoge und in „Bitte antworten“ der Familie. Das
 * Icon ist immer Dekoration, das Wort steht daneben.
 */
export const GOTTESDIENST_ICON: IconName = 'church';

export const EXTRA_ICON: Record<ExtraArt, IconName> = {
	hochzeit: 'gem',
	taufe: 'droplet',
	begraebnis: 'flame',
	andacht: 'hand-heart',
	sonstiges: 'sparkles'
};

export const PROBE_ICON: Record<ProbeArt, IconName> = {
	probe: 'users',
	ministunde: 'smile'
};
