import { START_ABEND_HERBST, START_ABEND_KOMMEND } from '#lib/demo/elternabendStart.ts';
import type { EntryGenerator, PageLoad } from './$types';

// Vorab gebaut werden die Start-Elternabende; neue erreicht man in der App.
export const entries: EntryGenerator = () => [
	{ id: START_ABEND_KOMMEND },
	{ id: START_ABEND_HERBST }
];

export const load: PageLoad = ({ params }) => ({ id: params.id });
