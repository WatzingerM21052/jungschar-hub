import {
	START_BRIEF_ELTERNABEND,
	START_BRIEF_JAHR,
	START_BRIEF_LAGER
} from '#lib/demo/elternbriefeStart.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Vorab gebaut werden die Startbriefe; neue Briefe erreicht man in der App.
export const entries: EntryGenerator = () => [
	{ id: START_BRIEF_JAHR },
	{ id: START_BRIEF_LAGER },
	{ id: START_BRIEF_ELTERNABEND }
];

export const load: PageLoad = ({ params }) => ({ id: params.id });
