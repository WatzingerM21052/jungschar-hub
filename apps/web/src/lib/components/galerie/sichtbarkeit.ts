import type { Sichtbarkeit } from '#lib/demo/galerie.ts';
import type { IconName } from '#lib/icons.ts';

/** Symbol je Sichtbarkeit, von eng (wer dabei war) bis weit (öffentlich). */
export const SICHT_ICON: Record<Sichtbarkeit, IconName> = {
	teilnehmende: 'lock',
	jungschar: 'users-round',
	oeffentlich: 'entdecken'
};
