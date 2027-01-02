/** Festtagsgrüße (Entscheidung 0053): je Zeitraum einmal, sie rechnen sich selbst aus. */
import { ostersonntag } from './minis/kirchenjahr';
import { tagSchluessel } from './kalender';
import { tagPlus } from './minis/dienstwochen';

/** Der echte Tag, auch in der Testversion (deren Uhr läuft im Kreis durch den Herbst). */
export const echtHeute = (): string => tagSchluessel(new Date());

export type Festgruss = { id: string; text: string };

export function festgruss(heute: string): Festgruss | null {
	const jahr = heute.slice(0, 4);
	const tag = heute.slice(5);
	if (tag >= '12-24' && tag <= '12-27')
		return { id: `weihnachten-${jahr}`, text: 'Frohe Weihnachten! 🎄' };
	if (tag >= '01-01' && tag <= '01-06')
		return { id: `neujahr-${jahr}`, text: `Alles Gute für ${jahr}! ✨` };
	const ostern = ostersonntag(Number(jahr));
	if (heute >= ostern && heute <= tagPlus(ostern, 2))
		return { id: `ostern-${jahr}`, text: 'Frohe Ostern! 🐣' };
	return null;
}

/** Der Tag im Adventkalender (1 bis 24), sonst `null`. */
export function adventTag(heute: string): number | null {
	const tag = Number(heute.slice(8, 10));
	return heute.slice(5, 7) === '12' && tag <= 24 ? tag : null;
}
